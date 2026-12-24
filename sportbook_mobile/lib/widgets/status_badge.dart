import 'package:material_ui/material_ui.dart';
import '../models/sport_models.dart';
import '../theme/app_theme.dart';

class StatusBadge extends StatelessWidget {
  final BookingStatus status;

  const StatusBadge({super.key, required this.status});

  @override
  Widget build(BuildContext context) {
    final (label, bgColor, textColor) = switch (status) {
      BookingStatus.confirmed => (
          'Đã xác nhận',
          const Color(0xFFDCFCE7),
          const Color(0xFF15803D),
        ),
      BookingStatus.pending => (
          'Chờ thanh toán',
          const Color(0xFFFEF3C7),
          const Color(0xFFB45309),
        ),
      BookingStatus.completed => (
          'Hoàn thành',
          const Color(0xFFDBEAFE),
          const Color(0xFF1D4ED8),
        ),
      BookingStatus.cancelled => (
          'Đã hủy',
          const Color(0xFFFEE2E2),
          AppColors.error,
        ),
    };

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: bgColor,
        borderRadius: BorderRadius.circular(20),
      ),
      child: Text(
        label,
        style: TextStyle(
          color: textColor,
          fontSize: 12,
          fontWeight: FontWeight.w700,
        ),
      ),
    );
  }
}
