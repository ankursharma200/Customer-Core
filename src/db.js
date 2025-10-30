import Dexie from 'dexie';

export const db = new Dexie('customerDB');
db.version(1).stores({
  customers: '++id, name, email, phone', // ++id is auto-incrementing primary key
});

