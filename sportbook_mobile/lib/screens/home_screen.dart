import 'package:material_ui/material_ui.dart';
import '../models/sport_models.dart';
import '../theme/app_theme.dart';
import '../widgets/field_card.dart';

class HomeScreen extends StatefulWidget {
  final List<CategoryModel> categories;
  final List<SportFieldModel> fields;
  final List<NotificationModel> notifications;
  final UserProfileModel? profile;
  final bool isLoading;
  final String? errorMessage;
  final Future<void> Function() onRefresh;
  final ValueChanged<SportFieldModel> onOpenFieldDetail;
  final ValueChanged<SportFieldModel> onQuickBookField;
  final VoidCallback onOpenAiTab;
  final ValueChanged<int> onMarkNotificationRead;

  const HomeScreen({
    super.key,
    required this.categories,
    required this.fields,
    required this.notifications,
    required this.profile,
    required this.isLoading,
    required this.errorMessage,
    required this.onRefresh,
    required this.onOpenFieldDetail,
    required this.onQuickBookField,
    required this.onOpenAiTab,
    required this.onMarkNotificationRead,
  });

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  String _selectedCategory = 'Tất cả';
  String _searchQuery = '';

  List<SportFieldModel> get _filteredFields {
    return widget.fields.where((field) {
      final matchesCategory = _selectedCategory == 'Tất cả' ||
          field.categoryNames.contains(_selectedCategory) ||
          field.primaryCategory == _selectedCategory;
      final query = _searchQuery.trim().toLowerCase();
      final matchesQuery = query.isEmpty ||
          field.name.toLowerCase().contains(query) ||
          field.address.toLowerCase().contains(query) ||
          field.primaryCategory.toLowerCase().contains(query);
      return matchesCategory && matchesQuery;
    }).toList();
  }

  int get _unreadCount =>
      widget.notifications.where((n) => !n.isRead).length;

  void _showNotificationsSheet() {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(22)),
      ),
      builder: (ctx) => DraggableScrollableSheet(
        expand: false,
        initialChildSize: 0.55,
        maxChildSize: 0.85,
        builder: (_, scrollController) => Column(
          children: [
            const SizedBox(height: 10),
            Container(
              width: 40,
              height: 4,
              decoration: BoxDecoration(
                color: AppColors.border,
                borderRadius: BorderRadius.circular(10),
              ),
            ),
            const Padding(
              padding: EdgeInsets.fromLTRB(20, 14, 20, 10),
              child: Row(
                children: [
                  Icon(Icons.notifications_active_outlined,
                      color: AppColors.primaryDark),
                  SizedBox(width: 8),
                  Text(
                    'Thông báo của bạn',
                    style: TextStyle(
                      fontSize: 17,
                      fontWeight: FontWeight.w800,
                      color: AppColors.secondary,
                    ),
                  ),
                ],
              ),
            ),
            const Divider(height: 1),
            Expanded(
              child: widget.notifications.isEmpty
                  ? const Center(
                      child: Text(
                        'Chưa có thông báo nào.',
                        style: TextStyle(color: AppColors.textMuted),
                      ),
                    )
                  : ListView.separated(
                      controller: scrollController,
                      padding: const EdgeInsets.all(16),
                      itemCount: widget.notifications.length,
                      separatorBuilder: (_, _) => const SizedBox(height: 10),
                      itemBuilder: (_, index) {
                        final item = widget.notifications[index];
                        return Material(
                          color: item.isRead
                              ? AppColors.surface
                              : AppColors.primarySoft,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                            side: BorderSide(
                              color: item.isRead
                                  ? AppColors.border
                                  : AppColors.primary.withValues(alpha: 0.4),
                            ),
                          ),
                          clipBehavior: Clip.antiAlias,
                          child: ListTile(
                            onTap: () {
                              if (!item.isRead) {
                                widget.onMarkNotificationRead(item.id);
                              }
                            },
                            leading: Icon(
                              item.isRead
                                  ? Icons.notifications_none_rounded
                                  : Icons.notifications_active_rounded,
                              color: item.isRead
                                  ? AppColors.textMuted
                                  : AppColors.primaryDark,
                            ),
                            title: Text(
                              item.title,
                              style: TextStyle(
                                fontWeight: item.isRead
                                    ? FontWeight.w600
                                    : FontWeight.w800,
                                fontSize: 14,
                              ),
                            ),
                            subtitle: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                const SizedBox(height: 3),
                                Text(item.message,
                                    style: const TextStyle(fontSize: 13)),
                                if (item.createdAt.isNotEmpty) ...[
                                  const SizedBox(height: 4),
                                  Text(
                                    item.createdAt,
                                    style: const TextStyle(
                                      fontSize: 11,
                                      color: AppColors.textMuted,
                                    ),
                                  ),
                                ],
                              ],
                            ),
                          ),
                        );
                      },
                    ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final fields = _filteredFields;
    final displayName = widget.profile?.fullName ?? 'Khách SportBook';
    final categoryItems = [
      const CategoryModel(id: 0, name: 'Tất cả'),
      ...widget.categories,
    ];

    return RefreshIndicator(
      color: AppColors.primary,
      onRefresh: widget.onRefresh,
      child: CustomScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        slivers: [
          // Header with greeting + notification bell
          SliverToBoxAdapter(
            child: Container(
              padding: const EdgeInsets.fromLTRB(20, 16, 20, 20),
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  colors: [AppColors.primaryDark, AppColors.primary],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
                borderRadius: BorderRadius.vertical(bottom: Radius.circular(26)),
              ),
              child: SafeArea(
                bottom: false,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        const CircleAvatar(
                          radius: 21,
                          backgroundColor: Colors.white24,
                          child: Icon(Icons.person_rounded,
                              color: Colors.white, size: 24),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Xin chào, $displayName',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 16,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              const SizedBox(height: 2),
                              const Row(
                                children: [
                                  Icon(Icons.cloud_done_outlined,
                                      color: Colors.white70, size: 14),
                                  SizedBox(width: 4),
                                  Text(
                                    'Đồng bộ trực tiếp với SportBook Web',
                                    style: TextStyle(
                                        color: Colors.white70, fontSize: 12),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),
                        Stack(
                          children: [
                            IconButton(
                              onPressed: _showNotificationsSheet,
                              icon: const Icon(Icons.notifications_outlined,
                                  color: Colors.white),
                            ),
                            if (_unreadCount > 0)
                              Positioned(
                                right: 8,
                                top: 8,
                                child: Container(
                                  padding: const EdgeInsets.all(4),
                                  decoration: const BoxDecoration(
                                    color: AppColors.warning,
                                    shape: BoxShape.circle,
                                  ),
                                  child: Text(
                                    _unreadCount > 9 ? '9+' : '$_unreadCount',
                                    style: const TextStyle(
                                      color: Colors.white,
                                      fontSize: 9,
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                ),
                              ),
                          ],
                        ),
                      ],
                    ),
                    const SizedBox(height: 18),
                    // Search Bar
                    Container(
                      decoration: BoxDecoration(
                        color: AppColors.surface,
                        borderRadius: BorderRadius.circular(14),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.08),
                            blurRadius: 12,
                            offset: const Offset(0, 4),
                          ),
                        ],
                      ),
                      child: TextField(
                        onChanged: (value) =>
                            setState(() => _searchQuery = value),
                        decoration: const InputDecoration(
                          hintText: 'Tìm tên sân, địa chỉ, môn thể thao...',
                          prefixIcon: Icon(Icons.search_rounded,
                              color: AppColors.primaryDark),
                          border: InputBorder.none,
                          enabledBorder: InputBorder.none,
                          focusedBorder: InputBorder.none,
                          contentPadding: EdgeInsets.symmetric(vertical: 14),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),

          // AI Banner
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 18, 20, 6),
              child: InkWell(
                onTap: widget.onOpenAiTab,
                borderRadius: BorderRadius.circular(16),
                child: Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: AppColors.primarySoft,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(
                      color: AppColors.primary.withValues(alpha: 0.35),
                    ),
                  ),
                  child: Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(
                          color: AppColors.primary,
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: const Icon(Icons.auto_awesome_rounded,
                            color: Colors.white, size: 22),
                      ),
                      const SizedBox(width: 14),
                      const Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'AI Tư Vấn Sân & Thời Tiết',
                              style: TextStyle(
                                fontSize: 15,
                                fontWeight: FontWeight.w700,
                                color: AppColors.secondary,
                              ),
                            ),
                            SizedBox(height: 3),
                            Text(
                              'Hỏi Gemini tư vấn trực tiếp theo danh sách sân trên hệ thống',
                              style: TextStyle(
                                  fontSize: 12.5, color: AppColors.text),
                            ),
                          ],
                        ),
                      ),
                      const Icon(Icons.arrow_forward_ios_rounded,
                          size: 16, color: AppColors.primaryDark),
                    ],
                  ),
                ),
              ),
            ),
          ),

          // Sport Categories
          SliverToBoxAdapter(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Padding(
                  padding: EdgeInsets.fromLTRB(20, 14, 20, 10),
                  child: Text(
                    'Môn thể thao',
                    style: TextStyle(
                      fontSize: 17,
                      fontWeight: FontWeight.w700,
                      color: AppColors.secondary,
                    ),
                  ),
                ),
                SizedBox(
                  height: 46,
                  child: ListView.separated(
                    padding: const EdgeInsets.symmetric(horizontal: 20),
                    scrollDirection: Axis.horizontal,
                    itemCount: categoryItems.length,
                    separatorBuilder: (_, _) => const SizedBox(width: 10),
                    itemBuilder: (context, index) {
                      final cat = categoryItems[index];
                      final isSelected = _selectedCategory == cat.name;
                      return ChoiceChip(
                        showCheckmark: false,
                        selected: isSelected,
                        onSelected: (_) =>
                            setState(() => _selectedCategory = cat.name),
                        avatar: Icon(
                          cat.id == 0 ? Icons.grid_view_rounded : cat.icon,
                          size: 18,
                          color: isSelected
                              ? Colors.white
                              : AppColors.primaryDark,
                        ),
                        label: Text(cat.name),
                        labelStyle: TextStyle(
                          color:
                              isSelected ? Colors.white : AppColors.secondary,
                          fontWeight: FontWeight.w600,
                          fontSize: 13.5,
                        ),
                        selectedColor: AppColors.primary,
                        backgroundColor: AppColors.surface,
                        side: BorderSide(
                          color: isSelected
                              ? AppColors.primary
                              : AppColors.border,
                        ),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      );
                    },
                  ),
                ),
              ],
            ),
          ),

          // Section Header
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 20, 20, 12),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    _selectedCategory == 'Tất cả'
                        ? 'Danh sách sân (${fields.length})'
                        : 'Sân $_selectedCategory (${fields.length})',
                    style: const TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w700,
                      color: AppColors.secondary,
                    ),
                  ),
                  if (_selectedCategory != 'Tất cả' || _searchQuery.isNotEmpty)
                    TextButton(
                      onPressed: () {
                        setState(() {
                          _selectedCategory = 'Tất cả';
                          _searchQuery = '';
                        });
                      },
                      child: const Text('Xóa lọc'),
                    ),
                ],
              ),
            ),
          ),

          // Loading / Error / Empty / Data
          if (widget.isLoading && widget.fields.isEmpty)
            const SliverToBoxAdapter(
              child: Padding(
                padding: EdgeInsets.symmetric(vertical: 60),
                child: Center(
                  child: CircularProgressIndicator(color: AppColors.primary),
                ),
              ),
            )
          else if (widget.errorMessage != null && widget.fields.isEmpty)
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Container(
                  padding: const EdgeInsets.all(18),
                  decoration: BoxDecoration(
                    color: AppColors.surface,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: AppColors.border),
                  ),
                  child: Column(
                    children: [
                      const Icon(Icons.cloud_off_rounded,
                          size: 48, color: AppColors.error),
                      const SizedBox(height: 12),
                      Text(
                        widget.errorMessage!,
                        textAlign: TextAlign.center,
                        style: const TextStyle(color: AppColors.text),
                      ),
                      const SizedBox(height: 14),
                      ElevatedButton.icon(
                        onPressed: widget.onRefresh,
                        icon: const Icon(Icons.refresh_rounded),
                        label: const Text('Thử kết nối lại'),
                      ),
                    ],
                  ),
                ),
              ),
            )
          else if (fields.isEmpty)
            const SliverToBoxAdapter(
              child: Padding(
                padding: EdgeInsets.symmetric(vertical: 48, horizontal: 24),
                child: Column(
                  children: [
                    Icon(Icons.search_off_rounded,
                        size: 52, color: AppColors.textMuted),
                    SizedBox(height: 12),
                    Text(
                      'Không tìm thấy sân phù hợp',
                      style: TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w600,
                        color: AppColors.secondary,
                      ),
                    ),
                  ],
                ),
              ),
            )
          else
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
              sliver: SliverList.builder(
                itemCount: fields.length,
                itemBuilder: (context, index) {
                  final field = fields[index];
                  return FieldCard(
                    field: field,
                    onTap: () => widget.onOpenFieldDetail(field),
                    onBookTap: () => widget.onQuickBookField(field),
                  );
                },
              ),
            ),
        ],
      ),
    );
  }
}
