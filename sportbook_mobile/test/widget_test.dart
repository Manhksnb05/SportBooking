import 'package:flutter_test/flutter_test.dart';
import 'package:sportbook_mobile/main.dart';
import 'package:sportbook_mobile/services/api_client.dart';

void main() {
  testWidgets('SportBook app renders Login screen and allows guest browsing',
      (WidgetTester tester) async {
    final apiClient = ApiClient();
    await tester.pumpWidget(SportBookApp(apiClient: apiClient));

    expect(find.text('SportBook'), findsOneWidget);
    expect(find.text('Đăng nhập'), findsWidgets);

    final guestBtn =
        find.text('Xem danh sách sân không cần đăng nhập →');
    await tester.ensureVisible(guestBtn);
    await tester.tap(guestBtn);
    await tester.pumpAndSettle();

    expect(find.text('Khám phá'), findsOneWidget);
    expect(find.text('Lịch đặt'), findsOneWidget);
    expect(find.text('AI Tư vấn'), findsOneWidget);
    expect(find.text('Cá nhân'), findsOneWidget);
  });
}
