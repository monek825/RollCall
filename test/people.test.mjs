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
    { display_name: 'Maria Angel Lie', group_code: 'L' }, { display_name: 'Maria Angelina Putri', group_code: 'L' },
    { display_name: 'Maria', group_code: 'A' }, { display_name: 'Maria Taken', group_code: 'A', username: 'maria' },
  ];
  assert.equal(matchRoster(users, 'maria angel', 'L').length, 1);
  assert.equal(matchRoster(users, 'Maria', 'L').length, 2);
  assert.equal(matchRoster(users, 'Maria', 'A').length, 1);
  assert.equal(matchRoster(users, 'Budi', 'L').length, 0);
  assert.equal(matchRoster(users, '  ', 'L').length, 0);
});
