const test = require('node:test');
const assert = require('node:assert/strict');
const { registerSchema, loginSchema } = require('../src/validators/authValidators');
const { createItemSchema } = require('../src/validators/itemValidators');
const { createRequestSchema, sendMessageSchema } = require('../src/validators/requestChatValidators');
const { isValidUuid } = require('../src/utils/helpers');

test('registerSchema normalizes email and accepts valid input', () => {
  const parsed = registerSchema.parse({
    name: '  Aarav Mehta  ',
    email: '  AARAV@College.EDU ',
    password: 'password123',
  });
  assert.equal(parsed.name, 'Aarav Mehta');
  assert.equal(parsed.email, 'aarav@college.edu');
});

test('registerSchema rejects short password and invalid email', () => {
  assert.throws(() =>
    registerSchema.parse({ name: 'Aarav', email: 'not-an-email', password: 'secret' })
  );
  assert.throws(() =>
    registerSchema.parse({ name: 'Aarav', email: 'a@b.com', password: '123' })
  );
});

test('loginSchema requires email and password', () => {
  assert.throws(() => loginSchema.parse({ email: 'a@b.com', password: '' }));
  const parsed = loginSchema.parse({ email: ' USER@Test.com ', password: 'pw' });
  assert.equal(parsed.email, 'user@test.com');
});

test('createItemSchema enforces price rules for DONATE vs SELL', () => {
  const donated = createItemSchema.parse({
    title: 'Desk Lamp',
    description: 'Working LED study lamp',
    category: 'Room Essentials',
    condition: 'Good',
    listing_type: 'DONATE',
    price: '500',
    college_name: '   ',
  });
  assert.equal(donated.price, 0);
  assert.equal(donated.college_name, null);
  assert.equal(donated.pickup_location, '');

  const sold = createItemSchema.parse({
    title: 'Scientific Calculator',
    description: 'Casio fx-991EX in box',
    category: 'Stationery',
    condition: 'Like New',
    listing_type: 'SELL',
    price: '450.5',
    pickup_location: 'Block B',
    college_name: '  The Apollo University  ',
  });
  assert.equal(sold.price, 450.5);
  assert.equal(sold.college_name, 'The Apollo University');

  assert.throws(() =>
    createItemSchema.parse({
      title: 'Kettle',
      description: 'Electric kettle 1.5L',
      category: 'Kitchen & Dining',
      condition: 'Good',
      listing_type: 'SELL',
      price: '0',
      pickup_location: 'Block C',
    })
  );

  assert.throws(() =>
    createItemSchema.parse({
      title: 'Kettle',
      description: 'Electric kettle 1.5L',
      category: 'Kitchen & Dining',
      condition: 'Good',
      listing_type: 'DONATE',
      price: '0',
      pickup_location: 'Block C',
      college_name: 'A',
    })
  );
});

test('request and message schemas validate UUID and non-empty body', () => {
  const validId = '11111111-1111-4111-8111-111111111111';
  assert.equal(isValidUuid(validId), true);
  assert.equal(isValidUuid('bad-id'), false);

  const reqData = createRequestSchema.parse({ item_id: validId, message: '  Hi! ' });
  assert.equal(reqData.message, 'Hi!');
  assert.throws(() => createRequestSchema.parse({ item_id: 'nope' }));
  assert.throws(() => sendMessageSchema.parse({ body: '   ' }));
});
