import axios from 'axios';

const token = localStorage.getItem('token');

export const api = axios.create({
  baseURL: 'https://34ed3da14740eddb.mokky.dev',
  headers: {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  },
});

export const authApi = axios.create({
  baseURL: 'https://34ed3da14740eddb.mokky.dev',
  headers: {
    'Content-Type': 'application/json',
  },
});

export const resources = {
  branches: '/branches',
  books: '/books',
  inventory: '/inventory',
  orders: '/orders',
  orderItems: '/order_items',
  shifts: '/shifts',
  users: '/users',
  transactions: '/transactions',
};
