import 'package:material_ui/material_ui.dart';
import '../models/sport_models.dart';
import '../theme/app_theme.dart';
import '../widgets/status_badge.dart';

class BookingHistoryScreen extends StatefulWidget {
  final List<BookingRecord> bookings;
  final bool isLoggedIn;
  final bool isLoading;
  final Future<void> Function() onRefresh;
  final Future<void> Function(int bookingId) onCancelBooking;
  final VoidCallback onRequireLogin;

  const BookingHistoryScreen({
    super.key,
    required this.bookings,
    required this.isLoggedIn,
    required this.isLoading,
    required this.onRefresh,
    required this.onCancelBooking,
    required this.onRequireLogin,
  });

  @override
  State<BookingHistoryScreen> createState() => _BookingHistoryScreenState();
}

class _BookingHistoryScreenState extends State<BookingHistoryScreen> {
  String _filter = 'Tất cả';
  static const _filters = ['Tất cả', 'Sắp tới', 'Hoàn thành', 'Đã hủy'];

  List<BookingRecord> get _filteredBookings {
    return widget.bookings.where((item) {
      return switch (_filter) {
        'Sắp tới' => item.status == BookingStatus.confirmed ||
            item.status == BookingStatus.pending,
        'Hoàn thành' => item.status == BookingStatus.completed,
        'Đã hủy' => item.status == BookingStatus.cancelled,
        _ => true,
      };
    }).toList();
  }

  Future<void> _confirmCancel(BookingRecord booking) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Xác nhận hủy lịch'),
        content: Text(
          'Bạn có chắc muốn hủy lịch ${booking.code} tại ${booking.fieldName}?\n(Lưu ý: hệ thống chỉ cho tự hủy trước giờ chơi ít nhất 24 tiếng.)',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Không'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: AppColors.error),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Hủy lịch'),
          ),
        ],
      ),
    );
    if (confirmed == true) {
      await widget.onCancelBooking(booking.id);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (!widget.isLoggedIn) {
      return Scaffold(
        appBar: AppBar(title: const Text('Lịch đặt sân của tôi')),
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(Icons.lock_outline_rounded,
                    size: 56, color: AppColors.textMuted),
                const SizedBox(height: 12),
                const Text(
                  'Đăng nhập để xem lịch đặt sân đồng bộ với Web',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w700,
                    color: AppColors.secondary,
                  ),
                ),
                const SizedBox(height: 16),
                ElevatedButton(
                  onPressed: widget.onRequireLogin,
                  child: const Text('Đăng nhập ngay'),
                ),
              ],
            ),
          ),
        ),
      );
    }

    final items = _filteredBookings;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Lịch đặt sân của tôi'),
        actions: [
          IconButton(
            onPressed: widget.onRefresh,
            icon: const Icon(Icons.refresh_rounded),
          ),
        ],
      ),
      body: Column(
        children: [
          SizedBox(
            height: 50,
            child: ListView.separated(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 6),
              scrollDirection: Axis.horizontal,
              itemCount: _filters.length,
              separatorBuilder: (_, _) => const SizedBox(width: 8),
              itemBuilder: (context, index) {
                final label = _filters[index];
                final selected = label == _filter;
                return ChoiceChip(
                  showCheckmark: false,
                  selected: selected,
                  onSelected: (_) => setState(() => _filter = label),
                  label: Text(label),
                  labelStyle: TextStyle(
                    color: selected ? Colors.white : AppColors.secondary,
                    fontWeight: FontWeight.w600,
                    fontSize: 13,
                  ),
                  selectedColor: AppColors.primary,
                  backgroundColor: AppColors.surface,
                  side: BorderSide(
                    color: selected ? AppColors.primary : AppColors.border,
                  ),
                );
              },
            ),
          ),
          Expanded(
            child: RefreshIndicator(
              color: AppColors.primary,
              onRefresh: widget.onRefresh,
              child: widget.isLoading && widget.bookings.isEmpty
                  ? const Center(
                      child:
                          CircularProgressIndicator(color: AppColors.primary),
                    )
                  : items.isEmpty
                      ? ListView(
                          physics: const AlwaysScrollableScrollPhysics(),
                          children: const [
                            SizedBox(height: 110),
                            Icon(Icons.event_busy_rounded,
                                size: 56, color: AppColors.textMuted),
                            SizedBox(height: 12),
                            Text(
                              'Chưa có lịch đặt sân nào',
                              textAlign: TextAlign.center,
                              style: TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w700,
                                color: AppColors.secondary,
                              ),
                            ),
                          ],
                        )
                      : ListView.builder(
                          physics: const AlwaysScrollableScrollPhysics(),
                          padding: const EdgeInsets.fromLTRB(20, 12, 20, 24),
                          itemCount: items.length,
                          itemBuilder: (context, index) {
                            final booking = items[index];
                            final canCancel =
                                booking.status == BookingStatus.confirmed ||
                                    booking.status == BookingStatus.pending;

                            return Container(
                              margin: const EdgeInsets.only(bottom: 14),
                              padding: const EdgeInsets.all(16),
                              decoration: BoxDecoration(
                                color: AppColors.surface,
                                borderRadius: BorderRadius.circular(16),
                                border: Border.all(color: AppColors.border),
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      Text(
                                        booking.code,
                                        style: const TextStyle(
                                          fontSize: 12.5,
                                          fontWeight: FontWeight.w700,
                                          color: AppColors.textMuted,
                                        ),
                                      ),
                                      const Spacer(),
                                      StatusBadge(status: booking.status),
                                    ],
                                  ),
                                  const SizedBox(height: 10),
                                  Text(
                                    booking.fieldName,
                                    style: const TextStyle(
                                      fontSize: 16,
                                      fontWeight: FontWeight.w800,
                                      color: AppColors.secondary,
                                    ),
                                  ),
                                  const SizedBox(height: 4),
                                  Text(
                                    '${booking.category} • ${booking.subCourtName}',
                                    style: const TextStyle(
                                      fontSize: 13.5,
                                      color: AppColors.primaryDark,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                  const SizedBox(height: 10),
                                  Row(
                                    children: [
                                      const Icon(Icons.calendar_today_outlined,
                                          size: 15, color: AppColors.textMuted),
                                      const SizedBox(width: 6),
                                      Text(
                                        booking.date,
                                        style: const TextStyle(
                                            fontSize: 13,
                                            color: AppColors.text),
                                      ),
                                      const SizedBox(width: 16),
                                      const Icon(Icons.schedule_rounded,
                                          size: 15, color: AppColors.textMuted),
                                      const SizedBox(width: 6),
                                      Expanded(
                                        child: Text(
                                          booking.timeSlot,
                                          overflow: TextOverflow.ellipsis,
                                          style: const TextStyle(
                                              fontSize: 13,
                                              color: AppColors.text),
                                        ),
                                      ),
                                    ],
                                  ),
                                  const Divider(height: 22),
                                  Row(
                                    children: [
                                      Column(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.start,
                                        children: [
                                          Text(
                                            booking.paymentMethod,
                                            style: const TextStyle(
                                              fontSize: 11.5,
                                              color: AppColors.textMuted,
                                            ),
                                          ),
                                          Text(
                                            formatCurrency(booking.totalPrice),
                                            style: const TextStyle(
                                              fontSize: 16,
                                              fontWeight: FontWeight.w800,
                                              color: AppColors.secondary,
                                            ),
                                          ),
                                        ],
                                      ),
                                      const Spacer(),
                                      if (canCancel)
                                        OutlinedButton(
                                          onPressed: () =>
                                              _confirmCancel(booking),
                                          style: OutlinedButton.styleFrom(
                                            foregroundColor: AppColors.error,
                                            side: const BorderSide(
                                                color: AppColors.error),
                                            padding: const EdgeInsets.symmetric(
                                              horizontal: 14,
                                              vertical: 8,
                                            ),
                                          ),
                                          child: const Text('Hủy lịch'),
                                        ),
                                    ],
                                  ),
                                ],
                              ),
                            );
                          },
                        ),
            ),
          ),
        ],
      ),
    );
  }
}
