import 'package:core/core.dart';
import 'package:test/test.dart';

void main() {
  test('money formats Brazilian currency with thousands separators', () {
    expect(money(0), 'R\$ 0,00');
    expect(money(-0.001), 'R\$ 0,00');
    expect(money(48.5), 'R\$ 48,50');
    expect(money(999.99), 'R\$ 999,99');
    expect(money(1000), 'R\$ 1.000,00');
    expect(money(1800), 'R\$ 1.800,00');
    expect(money(1555555.10), 'R\$ 1.555.555,10');
    expect(money(-1555555.10), '-R\$ 1.555.555,10');
  });

  test('compactMoney preserves exact Brazilian currency formatting without lossy suffixes', () {
    expect(compactMoney(1800), 'R\$ 1.800,00');
    expect(compactMoney(12500), 'R\$ 12.500,00');
    expect(compactMoney(1555555.55), 'R\$ 1.555.555,55');
    expect(compactMoney(15555555.55), 'R\$ 15.555.555,55');
    expect(compactMoney(-15555555.55), '-R\$ 15.555.555,55');
  });
}
