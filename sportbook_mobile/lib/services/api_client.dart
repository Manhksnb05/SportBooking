import 'dart:async';
import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import '../config/api_config.dart';

class ApiException implements Exception {
  final int? statusCode;
  final String message;

  const ApiException(this.message, {this.statusCode});

  @override
  String toString() => message;
}

class ApiClient {
  static const _tokenKey = 'sportbook_jwt_token';
  static const _refreshTokenKey = 'sportbook_refresh_token';
  static const _emailKey = 'sportbook_user_email';

  final http.Client _httpClient;
  String? _token;
  String? _refreshToken;
  String? _userEmail;

  ApiClient({http.Client? httpClient})
      : _httpClient = httpClient ?? http.Client();

  String? get token => _token;
  String? get userEmail => _userEmail;
  bool get isLoggedIn => _token != null && _token!.isNotEmpty;

  Future<void> init() async {
    await ApiConfig.loadSavedServerUrl();
    final prefs = await SharedPreferences.getInstance();
    _token = prefs.getString(_tokenKey);
    _refreshToken = prefs.getString(_refreshTokenKey);
    _userEmail = prefs.getString(_emailKey);
  }

  Future<void> saveSession({
    required String token,
    String? refreshToken,
    String? email,
  }) async {
    _token = token;
    if (refreshToken != null) _refreshToken = refreshToken;
    if (email != null) _userEmail = email;

    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_tokenKey, token);
    if (refreshToken != null) {
      await prefs.setString(_refreshTokenKey, refreshToken);
    }
    if (email != null) {
      await prefs.setString(_emailKey, email);
    }
  }

  Future<void> clearSession() async {
    _token = null;
    _refreshToken = null;
    _userEmail = null;
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_tokenKey);
    await prefs.remove(_refreshTokenKey);
    await prefs.remove(_emailKey);
  }

  Map<String, String> _headers({bool jsonBody = true}) {
    final map = <String, String>{
      'Accept': 'application/json',
    };
    if (jsonBody) {
      map['Content-Type'] = 'application/json; charset=utf-8';
    }
    if (_token != null && _token!.isNotEmpty) {
      map['Authorization'] = 'Bearer $_token';
    }
    return map;
  }

  Uri _uri(String path, [Map<String, String>? queryParams]) {
    final normalizedPath = path.startsWith('/') ? path : '/$path';
    return Uri.parse('${ApiConfig.apiBaseUrl}$normalizedPath')
        .replace(queryParameters: queryParams);
  }

  Future<dynamic> get(
    String path, {
    Map<String, String>? queryParams,
    bool retryAuth = true,
  }) async {
    try {
      final response = await _httpClient
          .get(_uri(path, queryParams), headers: _headers(jsonBody: false))
          .timeout(const Duration(seconds: 20));
      if (response.statusCode == 401 && retryAuth && await _tryRefresh()) {
        return await get(path, queryParams: queryParams, retryAuth: false);
      }
      return _handleResponse(response);
    } on ApiException {
      rethrow;
    } on TimeoutException {
      throw ApiException(
        'Hết thời gian kết nối tới máy chủ (${ApiConfig.serverOrigin}). Hãy kiểm tra Backend đã chạy chưa.',
      );
    } catch (e) {
      throw ApiException(
        'Không thể kết nối tới máy chủ (${ApiConfig.serverOrigin}). Hãy kiểm tra Backend Spring Boot đang chạy.',
      );
    }
  }

  Future<dynamic> post(
    String path, {
    Object? body,
    bool retryAuth = true,
    Duration timeout = const Duration(seconds: 30),
  }) async {
    try {
      final response = await _httpClient
          .post(
            _uri(path),
            headers: _headers(),
            body: body != null ? jsonEncode(body) : null,
          )
          .timeout(timeout);
      if (response.statusCode == 401 && retryAuth && await _tryRefresh()) {
        return await post(
          path,
          body: body,
          retryAuth: false,
          timeout: timeout,
        );
      }
      return _handleResponse(response);
    } on ApiException {
      rethrow;
    } on TimeoutException {
      throw ApiException(
        'Hết thời gian phản hồi từ máy chủ (${ApiConfig.serverOrigin}).',
      );
    } catch (_) {
      throw ApiException(
        'Không thể kết nối tới máy chủ (${ApiConfig.serverOrigin}).',
      );
    }
  }

  Future<dynamic> put(
    String path, {
    Object? body,
    bool retryAuth = true,
  }) async {
    try {
      final response = await _httpClient
          .put(
            _uri(path),
            headers: _headers(),
            body: body != null ? jsonEncode(body) : null,
          )
          .timeout(const Duration(seconds: 20));
      if (response.statusCode == 401 && retryAuth && await _tryRefresh()) {
        return await put(path, body: body, retryAuth: false);
      }
      return _handleResponse(response);
    } on ApiException {
      rethrow;
    } on TimeoutException {
      throw const ApiException('Hết thời gian phản hồi từ máy chủ.');
    } catch (_) {
      throw ApiException(
        'Không thể kết nối tới máy chủ (${ApiConfig.serverOrigin}).',
      );
    }
  }

  Future<dynamic> sendMultipart(
    String method,
    String path, {
    Map<String, String>? fields,
  }) async {
    try {
      final request = http.MultipartRequest(method, _uri(path));
      if (_token != null && _token!.isNotEmpty) {
        request.headers['Authorization'] = 'Bearer $_token';
      }
      if (fields != null) {
        request.fields.addAll(fields);
      }
      final streamed = await request.send().timeout(const Duration(seconds: 25));
      final response = await http.Response.fromStream(streamed);
      return _handleResponse(response);
    } on ApiException {
      rethrow;
    } catch (_) {
      throw ApiException(
        'Không thể gửi dữ liệu tới máy chủ (${ApiConfig.serverOrigin}).',
      );
    }
  }

  Future<bool> _tryRefresh() async {
    if (_token == null || _refreshToken == null) return false;
    try {
      final response = await _httpClient
          .post(
            _uri('/Auth/refresh-token'),
            headers: {'Content-Type': 'application/json; charset=utf-8'},
            body: jsonEncode({
              'token': _token,
              'refreshToken': _refreshToken,
            }),
          )
          .timeout(const Duration(seconds: 10));
      if (response.statusCode >= 200 && response.statusCode < 300) {
        final data = jsonDecode(utf8.decode(response.bodyBytes));
        if (data is Map<String, dynamic> && data['token'] != null) {
          await saveSession(
            token: data['token'].toString(),
            refreshToken: data['refreshToken']?.toString(),
          );
          return true;
        }
      }
    } catch (_) {
      // Ignore refresh errors
    }
    return false;
  }

  dynamic _handleResponse(http.Response response) {
    final rawText = utf8.decode(response.bodyBytes).trim();
    dynamic decoded;
    if (rawText.isNotEmpty) {
      try {
        decoded = jsonDecode(rawText);
      } catch (_) {
        decoded = rawText;
      }
    }

    if (response.statusCode >= 200 && response.statusCode < 300) {
      return decoded;
    }

    String message = 'Lỗi máy chủ (${response.statusCode})';
    if (decoded is Map<String, dynamic>) {
      message = (decoded['message'] ??
              decoded['Message'] ??
              decoded['error'] ??
              decoded['title'] ??
              message)
          .toString();
    } else if (decoded is String && decoded.isNotEmpty) {
      message = decoded;
    }

    if (response.statusCode == 401 && message.startsWith('Lỗi máy chủ')) {
      message = 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
    }

    throw ApiException(message, statusCode: response.statusCode);
  }
}
