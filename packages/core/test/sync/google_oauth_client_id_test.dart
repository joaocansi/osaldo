import 'package:test/test.dart';
import 'package:core/core.dart';

void main() {
  test('accepts a complete Google OAuth client ID', () {
    expect(
      GoogleOAuthClientId.isValid(
        '269181570829-example123.apps.googleusercontent.com',
      ),
      isTrue,
    );
  });

  test('rejects an ID missing the numeric project prefix', () {
    expect(
      GoogleOAuthClientId.isValid('example123.apps.googleusercontent.com'),
      isFalse,
    );
  });

  test('rejects empty and unrelated values', () {
    expect(GoogleOAuthClientId.isValid(''), isFalse);
    expect(GoogleOAuthClientId.isValid('not-a-client-id'), isFalse);
  });
}
