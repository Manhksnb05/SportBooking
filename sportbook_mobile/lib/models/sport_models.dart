import 'package:material_ui/material_ui.dart';
import '../config/api_config.dart';

class CategoryModel {
  final int id;
  final String name;

  const CategoryModel({
    required this.id,
    required this.name,
  });

  factory CategoryModel.fromJson(Map<String, dynamic> json) {
    return CategoryModel(
      id: (json['id'] as num?)?.toInt() ?? 0,
      name: (json['name'] ?? '').toString(),
    );
  }

  IconData get icon {
    final lower = name.toLowerCase();
    if (lower.contains('bóng đá') || lower.contains('bong da')) {
      return Icons.sports_soccer_rounded;
    }
    if (lower.contains('cầu lông') || lower.contains('cau long')) {
      return Icons.sports_tennis_rounded;
    }
    if (lower.contains('tennis')) {
      return Icons.sports_baseball_rounded;
    }
    if (lower.contains('bóng rổ') || lower.contains('bong ro')) {
      return Icons.sports_basketball_rounded;
    }
    if (lower.contains('pickleball')) {
      return Icons.sports_handball_rounded;
    }
    return Icons.sports_rounded;
  }
}

class SubCourtModel {
  final int id;
  final String name;
  final String status;

  const SubCourtModel({
    required this.id,
    required this.name,
    required this.status,
  });

  factory SubCourtModel.fromJson(Map<String, dynamic> json) {
    return SubCourtModel(
      id: (json['id'] as num?)?.toInt() ?? 0,
      name: (json['name'] ?? 'Sân con').toString(),
      status: (json['status'] ?? 'Active').toString(),
    );
  }

  bool get isActive => status.toLowerCase() == 'active';
}

class FieldOptionModel {
  final int id;
  final CategoryModel? category;
  final int pricePerHour;
  final String operatingHours;
  final String? peakStartTime;
  final String? peakEndTime;
  final int? peakHourPrice;
  final List<SubCourtModel> subCourts;

  const FieldOptionModel({
    required this.id,
    this.category,
    required this.pricePerHour,
    required this.operatingHours,
    this.peakStartTime,
    this.peakEndTime,
    this.peakHourPrice,
    required this.subCourts,
  });

  String get displayName => category?.name ?? 'Loại sân #$id';

  factory FieldOptionModel.fromJson(Map<String, dynamic> json) {
    final rawSubCourts = json['subCourts'] as List<dynamic>? ?? const [];
    return FieldOptionModel(
      id: (json['id'] as num?)?.toInt() ?? 0,
      category: json['category'] is Map<String, dynamic>
          ? CategoryModel.fromJson(json['category'] as Map<String, dynamic>)
          : null,
      pricePerHour: _parseMoney(json['price']),
      operatingHours: (json['operatingHours'] ?? '06:00 - 22:00').toString(),
      peakStartTime: _parseTimeString(json['peakStartTime']),
      peakEndTime: _parseTimeString(json['peakEndTime']),
      peakHourPrice: json['peakHourPrice'] != null
          ? _parseMoney(json['peakHourPrice'])
          : null,
      subCourts: rawSubCourts
          .whereType<Map<String, dynamic>>()
          .map(SubCourtModel.fromJson)
          .toList(),
    );
  }
}

class ReviewModel {
  final int id;
  final int rating;
  final String comment;
  final String userName;
  final String createdAt;

  const ReviewModel({
    required this.id,
    required this.rating,
    required this.comment,
    required this.userName,
    required this.createdAt,
  });

  factory ReviewModel.fromJson(Map<String, dynamic> json) {
    final user = json['user'] as Map<String, dynamic>?;
    return ReviewModel(
      id: (json['id'] as num?)?.toInt() ?? 0,
      rating: (json['rating'] as num?)?.toInt() ?? 5,
      comment: (json['comment'] ?? '').toString(),
      userName: (user?['fullName'] ?? user?['email'] ?? 'Người dùng').toString(),
      createdAt: _parseDateTimeDisplay(json['createdAt']),
    );
  }
}

class SportFieldModel {
  final int id;
  final String name;
  final String description;
  final String address;
  final String imageUrl;
  final String? googleMapLink;
  final String contactPhone;
  final List<FieldOptionModel> fieldOptions;
  final List<ReviewModel> reviews;

  const SportFieldModel({
    required this.id,
    required this.name,
    required this.description,
    required this.address,
    required this.imageUrl,
    this.googleMapLink,
    required this.contactPhone,
    required this.fieldOptions,
    required this.reviews,
  });

  String get primaryCategory {
    for (final opt in fieldOptions) {
      if (opt.category != null && opt.category!.name.isNotEmpty) {
        return opt.category!.name;
      }
    }
    return 'Thể thao';
  }

  List<String> get categoryNames {
    return fieldOptions
        .map((o) => o.category?.name)
        .whereType<String>()
        .where((s) => s.isNotEmpty)
        .toSet()
        .toList();
  }

  int get minPrice {
    if (fieldOptions.isEmpty) return 0;
    return fieldOptions
        .map((o) => o.pricePerHour)
        .reduce((a, b) => a < b ? a : b);
  }

  String get openHours {
    if (fieldOptions.isNotEmpty && fieldOptions.first.operatingHours.isNotEmpty) {
      return fieldOptions.first.operatingHours;
    }
    return '06:00 - 22:00';
  }

  double get averageRating {
    if (reviews.isEmpty) return 5.0;
    final sum = reviews.fold<int>(0, (prev, r) => prev + r.rating);
    return double.parse((sum / reviews.length).toStringAsFixed(1));
  }

  int get reviewCount => reviews.length;

  factory SportFieldModel.fromJson(Map<String, dynamic> json) {
    final rawOptions = json['fieldOptions'] as List<dynamic>? ?? const [];
    final rawReviews = json['reviews'] as List<dynamic>? ?? const [];
    final rawImages = json['images'] as List<dynamic>? ?? const [];

    String resolvedImage = ApiConfig.resolveImageUrl(json['imageUrl']?.toString());
    if (resolvedImage.isEmpty && rawImages.isNotEmpty) {
      final firstImg = rawImages.first;
      if (firstImg is Map<String, dynamic>) {
        resolvedImage = ApiConfig.resolveImageUrl(firstImg['imageUrl']?.toString());
      }
    }

    return SportFieldModel(
      id: (json['id'] as num?)?.toInt() ?? 0,
      name: (json['name'] ?? 'Sân thể thao').toString(),
      description: (json['description'] ?? 'Chưa có mô tả chi tiết cho sân này.').toString(),
      address: (json['address'] ?? 'TP. Hồ Chí Minh').toString(),
      imageUrl: resolvedImage,
      googleMapLink: json['googleMapLink']?.toString(),
      contactPhone: (json['contactPhone'] ?? 'Đang cập nhật').toString(),
      fieldOptions: rawOptions
          .whereType<Map<String, dynamic>>()
          .map(FieldOptionModel.fromJson)
          .toList(),
      reviews: rawReviews
          .whereType<Map<String, dynamic>>()
          .map(ReviewModel.fromJson)
          .toList(),
    );
  }
}

class BookedSlotModel {
  final int subCourtId;
  final String startTime; // HH:mm
  final String endTime; // HH:mm

  const BookedSlotModel({
    required this.subCourtId,
    required this.startTime,
    required this.endTime,
  });

  factory BookedSlotModel.fromJson(Map<String, dynamic> json) {
    final subCourtId =
        ((json['SubCourtId'] ?? json['subCourtId']) as num?)?.toInt() ?? 0;
    return BookedSlotModel(
      subCourtId: subCourtId,
      startTime: _parseTimeString(json['StartTime'] ?? json['startTime']) ?? '00:00',
      endTime: _parseTimeString(json['EndTime'] ?? json['endTime']) ?? '23:59',
    );
  }

  int get startMinutes => _toMinutes(startTime);
  int get endMinutes => _toMinutes(endTime);

  bool overlaps(int slotStartMin, int slotEndMin) {
    return slotStartMin < endMinutes && slotEndMin > startMinutes;
  }

  static int _toMinutes(String hhmm) {
    final parts = hhmm.split(':');
    if (parts.length < 2) return 0;
    final h = int.tryParse(parts[0]) ?? 0;
    final m = int.tryParse(parts[1]) ?? 0;
    return h * 60 + m;
  }
}

class TimeSlotOption {
  final String startTime; // HH:mm
  final String endTime; // HH:mm

  const TimeSlotOption({
    required this.startTime,
    required this.endTime,
  });

  String get label => '$startTime - $endTime';
  int get startMinutes => BookedSlotModel._toMinutes(startTime);
  int get endMinutes => BookedSlotModel._toMinutes(endTime);

  static const List<TimeSlotOption> standardSlots = [
    TimeSlotOption(startTime: '06:00', endTime: '07:00'),
    TimeSlotOption(startTime: '07:00', endTime: '08:00'),
    TimeSlotOption(startTime: '08:00', endTime: '09:00'),
    TimeSlotOption(startTime: '09:00', endTime: '10:00'),
    TimeSlotOption(startTime: '10:00', endTime: '11:00'),
    TimeSlotOption(startTime: '14:00', endTime: '15:00'),
    TimeSlotOption(startTime: '15:00', endTime: '16:00'),
    TimeSlotOption(startTime: '16:00', endTime: '17:00'),
    TimeSlotOption(startTime: '17:00', endTime: '18:00'),
    TimeSlotOption(startTime: '18:00', endTime: '19:00'),
    TimeSlotOption(startTime: '19:00', endTime: '20:00'),
    TimeSlotOption(startTime: '20:00', endTime: '21:00'),
    TimeSlotOption(startTime: '21:00', endTime: '22:00'),
  ];
}

enum BookingStatus { confirmed, pending, completed, cancelled }

class BookingRecord {
  final int id;
  final String code;
  final int subCourtId;
  final String fieldName;
  final String subCourtName;
  final String category;
  final String date;
  final String timeSlot;
  final int totalPrice;
  final String paymentMethod;
  final BookingStatus status;
  final String imageUrl;

  const BookingRecord({
    required this.id,
    required this.code,
    required this.subCourtId,
    required this.fieldName,
    required this.subCourtName,
    required this.category,
    required this.date,
    required this.timeSlot,
    required this.totalPrice,
    required this.paymentMethod,
    required this.status,
    required this.imageUrl,
  });

  factory BookingRecord.fromJson(
    Map<String, dynamic> json, {
    List<SportFieldModel> knownFields = const [],
  }) {
    final id = (json['id'] as num?)?.toInt() ?? 0;
    final subCourt = json['subCourt'] as Map<String, dynamic>?;
    final subCourtId = (subCourt?['id'] as num?)?.toInt() ?? 0;
    final subCourtName = (subCourt?['name'] ?? 'Sân #$subCourtId').toString();

    String fieldName = (json['fieldName'] ?? '').toString().trim();
    String category = (json['categoryName'] ?? '').toString().trim();
    String imageUrl = '';

    for (final field in knownFields) {
      for (final opt in field.fieldOptions) {
        for (final sc in opt.subCourts) {
          if (sc.id == subCourtId) {
            if (fieldName.isEmpty) fieldName = field.name;
            if (category.isEmpty) category = opt.displayName;
            imageUrl = field.imageUrl;
            break;
          }
        }
      }
    }
    if (fieldName.isEmpty) fieldName = 'Sân SportBook';
    if (category.isEmpty) category = 'Thể thao';

    final rawStatus = (json['status'] ?? 'Pending').toString().toLowerCase();
    final status = switch (rawStatus) {
      'confirmed' || 'paid' => BookingStatus.confirmed,
      'completed' => BookingStatus.completed,
      'cancelled' || 'canceled' => BookingStatus.cancelled,
      _ => BookingStatus.pending,
    };

    final start = _parseTimeString(json['startTime']) ?? '--:--';
    final end = _parseTimeString(json['endTime']) ?? '--:--';
    final rawPayment = (json['paymentMethod'] ?? 'AtField').toString();
    final paymentLabel = rawPayment.toLowerCase().contains('momo')
        ? 'Ví MoMo'
        : 'Tiền mặt tại sân';

    return BookingRecord(
      id: id,
      code: 'SB-${id.toString().padLeft(4, '0')}',
      subCourtId: subCourtId,
      fieldName: fieldName,
      subCourtName: subCourtName,
      category: category,
      date: _parseDateDisplay(json['bookingDate']),
      timeSlot: '$start - $end',
      totalPrice: _parseMoney(json['totalPrice']),
      paymentMethod: paymentLabel,
      status: status,
      imageUrl: imageUrl,
    );
  }
}

class UserProfileModel {
  final String id;
  final String email;
  final String fullName;
  final String? phoneNumber;
  final String? address;
  final String? dateOfBirth;
  final String? avatar;

  const UserProfileModel({
    required this.id,
    required this.email,
    required this.fullName,
    this.phoneNumber,
    this.address,
    this.dateOfBirth,
    this.avatar,
  });

  factory UserProfileModel.fromJson(Map<String, dynamic> json) {
    return UserProfileModel(
      id: (json['id'] ?? '').toString(),
      email: (json['email'] ?? '').toString(),
      fullName: (json['fullName'] ?? json['email'] ?? 'Khách Hàng').toString(),
      phoneNumber: json['phoneNumber']?.toString(),
      address: json['address']?.toString(),
      dateOfBirth: _parseDateIso(json['dateOfBirth']),
      avatar: json['avatar']?.toString(),
    );
  }
}

class NotificationModel {
  final int id;
  final String title;
  final String message;
  final String type;
  final bool isRead;
  final String createdAt;

  const NotificationModel({
    required this.id,
    required this.title,
    required this.message,
    required this.type,
    required this.isRead,
    required this.createdAt,
  });

  factory NotificationModel.fromJson(Map<String, dynamic> json) {
    return NotificationModel(
      id: (json['id'] as num?)?.toInt() ?? 0,
      title: (json['title'] ?? 'Thông báo').toString(),
      message: (json['message'] ?? '').toString(),
      type: (json['type'] ?? 'General').toString(),
      isRead: (json['isRead'] ?? json['read']) == true,
      createdAt: _parseDateTimeDisplay(json['createdAt']),
    );
  }
}

class IncidentModel {
  final int id;
  final String title;
  final String description;
  final String status;
  final String createdAt;

  const IncidentModel({
    required this.id,
    required this.title,
    required this.description,
    required this.status,
    required this.createdAt,
  });

  factory IncidentModel.fromJson(Map<String, dynamic> json) {
    return IncidentModel(
      id: (json['id'] as num?)?.toInt() ?? 0,
      title: (json['title'] ?? '').toString(),
      description: (json['description'] ?? '').toString(),
      status: (json['status'] ?? 'Pending').toString(),
      createdAt: _parseDateTimeDisplay(json['createdAt']),
    );
  }
}

class ChatMessage {
  final bool isUser;
  final String text;
  final String time;

  const ChatMessage({
    required this.isUser,
    required this.text,
    required this.time,
  });
}

// --- JSON Parsing Helpers for Spring Boot / Jackson date-time formats ---

int _parseMoney(dynamic value) {
  if (value == null) return 0;
  if (value is num) return value.round();
  return double.tryParse(value.toString())?.round() ?? 0;
}

String? _parseTimeString(dynamic value) {
  if (value == null) return null;
  if (value is List && value.length >= 2) {
    final h = value[0].toString().padLeft(2, '0');
    final m = value[1].toString().padLeft(2, '0');
    return '$h:$m';
  }
  final str = value.toString();
  if (str.length >= 5) return str.substring(0, 5);
  return str;
}

String? _parseDateIso(dynamic value) {
  if (value == null) return null;
  if (value is List && value.length >= 3) {
    final y = value[0].toString().padLeft(4, '0');
    final m = value[1].toString().padLeft(2, '0');
    final d = value[2].toString().padLeft(2, '0');
    return '$y-$m-$d';
  }
  final str = value.toString();
  if (str.length >= 10) return str.substring(0, 10);
  return str;
}

String _parseDateDisplay(dynamic value) {
  final iso = _parseDateIso(value);
  if (iso == null) return '--/--/----';
  final parts = iso.split('-');
  if (parts.length == 3) {
    return '${parts[2]}/${parts[1]}/${parts[0]}';
  }
  return iso;
}

String _parseDateTimeDisplay(dynamic value) {
  if (value == null) return '';
  if (value is List && value.length >= 5) {
    final d = value[2].toString().padLeft(2, '0');
    final mo = value[1].toString().padLeft(2, '0');
    final y = value[0].toString();
    final h = value[3].toString().padLeft(2, '0');
    final mi = value[4].toString().padLeft(2, '0');
    return '$d/$mo/$y $h:$mi';
  }
  final str = value.toString();
  final parsed = DateTime.tryParse(str);
  if (parsed != null) {
    final d = parsed.day.toString().padLeft(2, '0');
    final mo = parsed.month.toString().padLeft(2, '0');
    final h = parsed.hour.toString().padLeft(2, '0');
    final mi = parsed.minute.toString().padLeft(2, '0');
    return '$d/$mo/${parsed.year} $h:$mi';
  }
  return str;
}
