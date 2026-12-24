import 'package:material_ui/material_ui.dart';
import '../models/sport_models.dart';
import '../services/api_client.dart';
import '../services/sportbook_api.dart';
import 'ai_chat_screen.dart';
import 'booking_history_screen.dart';
import 'booking_screen.dart';
import 'field_detail_screen.dart';
import 'home_screen.dart';
import 'profile_screen.dart';

class MainShell extends StatefulWidget {
  final SportBookApi api;
  final bool isLoggedIn;
  final VoidCallback onLogout;
  final VoidCallback onRequireLogin;

  const MainShell({
    super.key,
    required this.api,
    required this.isLoggedIn,
    required this.onLogout,
    required this.onRequireLogin,
  });

  @override
  State<MainShell> createState() => _MainShellState();
}

class _MainShellState extends State<MainShell> {
  int _currentIndex = 0;

  List<CategoryModel> _categories = [];
  List<SportFieldModel> _fields = [];
  List<BookingRecord> _bookings = [];
  List<NotificationModel> _notifications = [];
  UserProfileModel? _profile;

  bool _loadingHome = true;
  bool _loadingBookings = false;
  String? _homeError;

  @override
  void initState() {
    super.initState();
    _loadAllData();
  }

  @override
  void didUpdateWidget(covariant MainShell oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.isLoggedIn != widget.isLoggedIn) {
      _loadAllData();
    }
  }

  Future<void> _loadAllData() async {
    setState(() {
      _loadingHome = true;
      _homeError = null;
      if (widget.isLoggedIn) _loadingBookings = true;
    });

    try {
      final results = await Future.wait([
        widget.api.getCategories(),
        widget.api.getFields(),
      ]);

      final categories = results[0] as List<CategoryModel>;
      final fields = results[1] as List<SportFieldModel>;

      if (!mounted) return;
      setState(() {
        _categories = categories;
        _fields = fields;
        _loadingHome = false;
      });

      if (widget.isLoggedIn) {
        await _loadAuthenticatedData(fields);
      } else {
        setState(() {
          _bookings = [];
          _notifications = [];
          _profile = null;
          _loadingBookings = false;
        });
      }
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _loadingHome = false;
        _loadingBookings = false;
        _homeError = e.message;
      });
    }
  }

  Future<void> _loadAuthenticatedData(List<SportFieldModel> fields) async {
    setState(() => _loadingBookings = true);
    try {
      final results = await Future.wait([
        widget.api.getMyBookings(knownFields: fields),
        widget.api.getProfile().catchError((_) => UserProfileModel(
              id: '',
              email: widget.api.client.userEmail ?? '',
              fullName: widget.api.client.userEmail ?? 'Thành viên',
            )),
        widget.api.getNotifications().catchError((_) => <NotificationModel>[]),
      ]);
      if (!mounted) return;
      setState(() {
        _bookings = results[0] as List<BookingRecord>;
        _profile = results[1] as UserProfileModel;
        _notifications = results[2] as List<NotificationModel>;
        _loadingBookings = false;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _loadingBookings = false);
      if (e.statusCode == 401) {
        widget.onLogout();
      }
    }
  }

  Future<void> _refreshBookings() async {
    if (!widget.isLoggedIn) return;
    await _loadAuthenticatedData(_fields);
  }

  void _openBookingScreen(SportFieldModel field, FieldOptionModel option) {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => BookingScreen(
          api: widget.api,
          field: field,
          option: option,
          knownFields: _fields,
          isLoggedIn: widget.isLoggedIn,
          onRequireLogin: widget.onRequireLogin,
          onBookingCreated: (record) {
            setState(() {
              _bookings.insert(0, record);
              _currentIndex = 1;
            });
            _refreshBookings();
          },
        ),
      ),
    );
  }

  void _openFieldDetail(SportFieldModel field) {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => FieldDetailScreen(
          api: widget.api,
          field: field,
          isLoggedIn: widget.isLoggedIn,
          onProceedToBooking: _openBookingScreen,
        ),
      ),
    );
  }

  Future<void> _cancelBooking(int bookingId) async {
    try {
      await widget.api.cancelBooking(bookingId);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Đã hủy lịch đặt sân thành công.')),
      );
      await _refreshBookings();
    } on ApiException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(e.message)),
      );
    }
  }

  Future<void> _markNotificationRead(int id) async {
    try {
      await widget.api.markNotificationRead(id);
      if (!mounted) return;
      setState(() {
        _notifications = _notifications
            .map((n) => n.id == id
                ? NotificationModel(
                    id: n.id,
                    title: n.title,
                    message: n.message,
                    type: n.type,
                    isRead: true,
                    createdAt: n.createdAt,
                  )
                : n)
            .toList();
      });
    } catch (_) {
      // Ignore transient errors
    }
  }

  @override
  Widget build(BuildContext context) {
    final screens = [
      HomeScreen(
        categories: _categories,
        fields: _fields,
        notifications: _notifications,
        profile: _profile,
        isLoading: _loadingHome,
        errorMessage: _homeError,
        onRefresh: _loadAllData,
        onOpenFieldDetail: _openFieldDetail,
        onQuickBookField: (field) {
          if (field.fieldOptions.isNotEmpty) {
            _openBookingScreen(field, field.fieldOptions.first);
          } else {
            _openFieldDetail(field);
          }
        },
        onOpenAiTab: () => setState(() => _currentIndex = 2),
        onMarkNotificationRead: _markNotificationRead,
      ),
      BookingHistoryScreen(
        bookings: _bookings,
        isLoggedIn: widget.isLoggedIn,
        isLoading: _loadingBookings,
        onRefresh: _refreshBookings,
        onCancelBooking: _cancelBooking,
        onRequireLogin: widget.onRequireLogin,
      ),
      AiChatScreen(api: widget.api),
      ProfileScreen(
        api: widget.api,
        profile: _profile,
        isLoggedIn: widget.isLoggedIn,
        totalBookings: _bookings.length,
        onRefreshAll: _loadAllData,
        onLogout: widget.onLogout,
        onRequireLogin: widget.onRequireLogin,
      ),
    ];

    return Scaffold(
      body: IndexedStack(
        index: _currentIndex,
        children: screens,
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _currentIndex,
        onDestinationSelected: (index) {
          setState(() => _currentIndex = index);
          if (index == 1 && widget.isLoggedIn) {
            _refreshBookings();
          }
        },
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.explore_outlined),
            selectedIcon: Icon(Icons.explore_rounded),
            label: 'Khám phá',
          ),
          NavigationDestination(
            icon: Icon(Icons.calendar_month_outlined),
            selectedIcon: Icon(Icons.calendar_month_rounded),
            label: 'Lịch đặt',
          ),
          NavigationDestination(
            icon: Icon(Icons.auto_awesome_outlined),
            selectedIcon: Icon(Icons.auto_awesome_rounded),
            label: 'AI Tư vấn',
          ),
          NavigationDestination(
            icon: Icon(Icons.person_outline_rounded),
            selectedIcon: Icon(Icons.person_rounded),
            label: 'Cá nhân',
          ),
        ],
      ),
    );
  }
}
