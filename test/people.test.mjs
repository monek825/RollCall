import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const { matchRoster, parseRoster } = await import('../js/people.js');

test('reads a pasted list', () => {
  const list = parseRoster('# note\nlost line\nKELOMPOK A\n1. Ana  Putri\n2 Budi\n\nKelompok N\nCici\nKelompok Z\nNobody');
  assert.deepEqual(list, [
    { display_name: 'Ana Putri', group_code: 'A' }, { display_name: 'Budi', group_code: 'A' }, { display_name: 'Cici', group_code: 'N' },
  ]);
  assert.deepEqual(parseRoster(''), []);
});

test('finds a child on the list by part of the name', () => {
  const users = [
    { display_name: 'Contoh Intan Sari', group_code: 'L' }, { display_name: 'Contoh Intania Dewi', group_code: 'L' },
    { display_name: 'Contoh', group_code: 'A' }, { display_name: 'Contoh Punya', group_code: 'A', username: 'contoh' },
  ];
  assert.equal(matchRoster(users, 'contoh intan', 'L').length, 1);
  assert.equal(matchRoster(users, 'Contoh', 'L').length, 2);
  assert.equal(matchRoster(users, 'Contoh', 'A').length, 1);
  assert.equal(matchRoster(users, 'Budi', 'L').length, 0);
  assert.equal(matchRoster(users, '  ', 'L').length, 0);
});
