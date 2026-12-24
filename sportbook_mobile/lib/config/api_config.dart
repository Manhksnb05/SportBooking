import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

class ApiConfig {
  static const String _serverUrlKey = 'sportbook_server_url';
  static String? _customServerOrigin;

  static String get defaultServerOrigin {
    if (kIsWeb) {
      return 'http://localhost:8080';
    }
    if (defaultTargetPlatform == TargetPlatform.android) {
      // Android Emulator maps host machine localhost to 10.0.2.2
      return 'http://10.0.2.2:8080';
    }
    return 'http://localhost:8080';
  }

  static String get serverOrigin => _customServerOrigin ?? defaultServerOrigin;

  static String get apiBaseUrl => '$serverOrigin/api';

  static Future<void> loadSavedServerUrl() async {
    final prefs = await SharedPreferences.getInstance();
    final saved = prefs.getString(_serverUrlKey);
    if (saved != null && saved.trim().isNotEmpty) {
      _customServerOrigin = _normalizeOrigin(saved);
    }
  }

  static Future<void> setServerOrigin(String url) async {
    final normalized = _normalizeOrigin(url);
    final prefs = await SharedPreferences.getInstance();
    if (normalized.isEmpty) {
      _customServerOrigin = null;
      await prefs.remove(_serverUrlKey);
    } else {
      _customServerOrigin = normalized;
      await prefs.setString(_serverUrlKey, normalized);
    }
  }

  static Future<void> resetServerOrigin() async {
    _customServerOrigin = null;
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_serverUrlKey);
  }

  static String _normalizeOrigin(String raw) {
    var trimmed = raw.trim();
    while (trimmed.endsWith('/')) {
      trimmed = trimmed.substring(0, trimmed.length - 1);
    }
    if (trimmed.endsWith('/api')) {
      trimmed = trimmed.substring(0, trimmed.length - 4);
    }
    return trimmed;
  }

  static String resolveImageUrl(String? rawUrl) {
    if (rawUrl == null || rawUrl.trim().isEmpty) return '';
    final url = rawUrl.trim();
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    if (url.startsWith('/')) {
      return '$serverOrigin$url';
    }
    return '$serverOrigin/$url';
  }
}
