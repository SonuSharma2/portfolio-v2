// The "find the bug" game. Each round is a made-up API response. `bug` is the index of the wrong line, or -1 when nothing is wrong.
export interface Round { request: string; task: string; lines: [string, string][]; bug: number; why: string }
export const rounds: Round[] = [
  { request: 'GET /cart', task: 'The cart has 2 shirts at Rs 500 each.', bug: 4,
    lines: [['Status', '200 OK'], ['item', '"Shirt"'], ['quantity', '2'], ['price', '500'], ['total', '1500']],
    why: 'Two shirts at 500 make 1000, not 1500.' },
  { request: 'POST /login', task: 'Someone logs in with the wrong password.', bug: 0,
    lines: [['Status', '200 OK'], ['error', '"Wrong password"'], ['token', 'null']],
    why: 'A failed login should return 401, not 200 OK.' },
  { request: 'GET /orders/7', task: 'Order 7 was delivered this morning.', bug: -1,
    lines: [['Status', '200 OK'], ['id', '7'], ['state', '"delivered"'], ['items', '3']],
    why: 'Nothing was wrong. Knowing when to pass is part of testing.' },
  { request: 'GET /users/42', task: 'Open the public profile of user 42.', bug: 4,
    lines: [['Status', '200 OK'], ['id', '42'], ['name', '"Asha"'], ['city', '"Pokhara"'], ['password', '"asha123"']],
    why: 'An API should never send back a password.' },
  { request: 'POST /bookings', task: 'Book one seat on a bus with 40 seats.', bug: 2,
    lines: [['Status', '201 Created'], ['bus_seats', '40'], ['your_seat', '57'], ['paid', 'true']],
    why: 'Seat 57 does not exist on a 40-seat bus.' },
];
export const tries = 3;
