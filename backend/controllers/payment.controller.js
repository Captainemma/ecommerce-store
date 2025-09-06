import Coupon from "../models/coupon.model.js";
import Order from "../models/order.model.js";
import { paystack } from "../lib/paystack.js";

export const createCheckoutSession = async (req, res) => {
	try {
		const { products, couponCode } = req.body;

		if (!Array.isArray(products) || products.length === 0) {
			return res.status(400).json({ error: "Invalid or empty products array" });
		}

		let totalAmount = 0;
		products.forEach((product) => {
			totalAmount += product.price * product.quantity;
		});

		let coupon = null;
		if (couponCode) {
			coupon = await Coupon.findOne({ code: couponCode, userId: req.user._id, isActive: true });
			if (coupon) {
				totalAmount -= (totalAmount * coupon.discountPercentage) / 100;
			}
		}

		// Paystack initialization
		const response = await paystack.transaction.initialize({
			email: req.user.email,
			amount: Math.round(totalAmount * 100), // Convert to kobo
			reference: `ref_${Date.now()}_${req.user._id}`,
			callback_url: `${process.env.CLIENT_URL}/purchase-success`, // ← This should point to FRONTEND
			metadata: {
				userId: req.user._id.toString(),
				couponCode: couponCode || "",
				products: JSON.stringify(
					products.map((p) => ({
						id: p._id,
						quantity: p.quantity,
						price: p.price,
					}))
				),
			},
		});

		if (totalAmount >= 200) {
			await createNewCoupon(req.user._id);
		}

		res.status(200).json({ 
			authorization_url: response.data.authorization_url, 
			reference: response.data.reference,
			totalAmount: totalAmount 
		});
	} catch (error) {
		console.error("Error processing checkout:", error);
		res.status(500).json({ message: "Error processing checkout", error: error.message });
	}
};

export const checkoutSuccess = async (req, res) => {
	try {
		const { reference } = req.body;
		
		// Verify payment with Paystack
		const response = await paystack.transaction.verify(reference);

		if (response.data.status === "success") {
			const metadata = response.data.metadata;

			if (metadata.couponCode) {
				await Coupon.findOneAndUpdate(
					{
						code: metadata.couponCode,
						userId: metadata.userId,
					},
					{
						isActive: false,
					}
				);
			}

			// Create a new Order
			const products = JSON.parse(metadata.products);
			const newOrder = new Order({
				user: metadata.userId,
				products: products.map((product) => ({
					product: product.id,
					quantity: product.quantity,
					price: product.price,
				})),
				totalAmount: response.data.amount / 100, // Convert from kobo to dollars
				paystackReference: reference,
			});

			await newOrder.save();

			res.status(200).json({
				success: true,
				message: "Payment successful, order created, and coupon deactivated if used.",
				orderId: newOrder._id,
			});
		} else {
			res.status(400).json({ message: "Payment not successful" });
		}
	} catch (error) {
		console.error("Error processing successful checkout:", error);
		res.status(500).json({ message: "Error processing successful checkout", error: error.message });
	}
};

// Remove createStripeCoupon function as Paystack doesn't have coupon system like Stripe

async function createNewCoupon(userId) {
	await Coupon.findOneAndDelete({ userId });

	const newCoupon = new Coupon({
		code: "GIFT" + Math.random().toString(36).substring(2, 8).toUpperCase(),
		discountPercentage: 10,
		expirationDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
		userId: userId,
	});

	await newCoupon.save();

	return newCoupon;
}