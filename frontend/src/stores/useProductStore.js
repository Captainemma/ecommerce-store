import { create } from "zustand";
import toast from "react-hot-toast";
import axios from "../lib/axios";

export const useProductStore = create((set) => ({
	products: [],
	loading: false,
	error: null, // Add error state here

	setProducts: (products) => set({ products }),
	createProduct: async (productData) => {
		set({ loading: true });
		try {
			const res = await axios.post("/products", productData);
			set((prevState) => ({
				products: [...prevState.products, res.data],
				loading: false,
			}));
		} catch (error) {
			toast.error(error.response.data.error);
			set({ loading: false });
		}
	},
	
	fetchAllProducts: async () => {
	set({ loading: true, error: null });
	try {
		const response = await axios.get("/products");
		// Handle both response formats
		const productsData = Array.isArray(response.data) ? response.data : 
		                   response.data.products || [];
		set({ products: productsData, loading: false, error: null });
	} catch (error) {
		const errorMsg = error.response?.data?.error || "Failed to fetch products";
		set({ error: errorMsg, loading: false });
		toast.error(errorMsg);
	}
},

	fetchProductsByCategory: async (category) => {
	set({ loading: true, error: null });
	try {
		const response = await axios.get(`/products/category/${category}`);
		// Handle both response formats
		const productsData = Array.isArray(response.data) ? response.data : 
		                   response.data.products || [];
		set({ products: productsData, loading: false, error: null });
	} catch (error) {
		const errorMsg = error.response?.data?.error || "Failed to fetch products";
		set({ error: errorMsg, loading: false, products: [] });
		toast.error(errorMsg);
	}
},

	deleteProduct: async (productId) => {
		set({ loading: true });
		try {
			await axios.delete(`/products/${productId}`);
			set((prevState) => ({
				products: prevState.products.filter((product) => product._id !== productId),
				loading: false,
			}));
		} catch (error) {
			set({ loading: false });
			toast.error(error.response.data.error || "Failed to delete product");
		}
	},
	toggleFeaturedProduct: async (productId) => {
		set({ loading: true });
		try {
			const response = await axios.patch(`/products/${productId}`);
			set((prevState) => ({
				products: prevState.products.map((product) =>
					product._id === productId ? { ...product, isFeatured: response.data.isFeatured } : product
				),
				loading: false,
			}));
		} catch (error) {
			set({ loading: false });
			toast.error(error.response.data.error || "Failed to update product");
		}
	},
	
	fetchFeaturedProducts: async () => {
	set({ loading: true, error: null });
	try {
		const response = await axios.get("/products/featured");
		// Handle both response formats
		const productsData = Array.isArray(response.data) ? response.data : 
		                   response.data.products || [];
		set({ products: productsData, loading: false, error: null });
	} catch (error) {
		const errorMsg = "Failed to fetch featured products";
		set({ error: errorMsg, loading: false });
		console.log("Error fetching featured products:", error);
	}
},

}));