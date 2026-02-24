import { create } from 'zustand';

const useInventoryStore = create((set) => ({
  products: [],
  movements: [],
  orders: [],
  courses: [],
  menus: [],
  loading: false,

  setProducts: (products) => set({ products }),
  setMovements: (movements) => set({ movements }),
  setOrders: (orders) => set({ orders }),
  setCourses: (courses) => set({ courses }),
  setMenus: (menus) => set({ menus }),
  setLoading: (loading) => set({ loading }),
}));

export default useInventoryStore;
