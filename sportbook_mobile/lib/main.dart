import 'package:material_ui/material_ui.dart';
import 'screens/login_screen.dart';
import 'screens/main_shell.dart';
import 'services/api_client.dart';
import 'services/sportbook_api.dart';
import 'theme/app_theme.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final apiClient = ApiClient();
  await apiClient.init();
  runApp(SportBookApp(apiClient: apiClient));
}

class SportBookApp extends StatefulWidget {
  final ApiClient apiClient;

  const SportBookApp({super.key, required this.apiClient});

  @override
  State<SportBookApp> createState() => _SportBookAppState();
}

class _SportBookAppState extends State<SportBookApp> {
  late final SportBookApi _api;
  late bool _isLoggedIn;
  bool _guestMode = false;

  @override
  void initState() {
    super.initState();
    _api = SportBookApi(widget.apiClient);
    _isLoggedIn = widget.apiClient.isLoggedIn;
  }

  Future<void> _handleLogout() async {
    await _api.logout();
    if (!mounted) return;
    setState(() {
      _isLoggedIn = false;
      _guestMode = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    final showMain = _isLoggedIn || _guestMode;

    return MaterialApp(
      title: 'SportBook',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      home: showMain
          ? MainShell(
              api: _api,
              isLoggedIn: _isLoggedIn,
              onLogout: _handleLogout,
              onRequireLogin: () => setState(() {
                _guestMode = false;
                _isLoggedIn = false;
              }),
            )
          : LoginScreen(
              api: _api,
              onLoginSuccess: () => setState(() {
                _isLoggedIn = true;
                _guestMode = false;
              }),
              onContinueAsGuest: () => setState(() {
                _guestMode = true;
              }),
            ),
    );
  }
}
