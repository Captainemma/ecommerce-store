import axios from "axios";

const axiosInstance = axios.create({
	baseURL: "http://localhost:2000/api", // Direct URL - remove the conditional logic
	withCredentials: true,
});

export default axiosInstance;