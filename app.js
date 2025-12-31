import express from "express";
import axios from "axios";
import cors from "cors";
import dotenv from "dotenv";
dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// ---- ENV CREDENTIALS ----
const CLIENT_ID = process.env.CLIENT_ID || "M23BDKWK2DRIU_2512192006";
const CLIENT_SECRET = process.env.CLIENT_SECRET || "asdasfa-fd21-4af1-a0a1-e288affe4086";
const BASE_URL =process.env.BASE_URL || "https://api-preprod.phonepe.com/apis/pg-sandbox";

// ---- OAuth TOKEN ----
async function getAccessToken() {

  const requestBodyJson = {
  "client_version": 1,
  "grant_type": "client_credentials",
  "client_id": CLIENT_ID,
  "client_secret": CLIENT_SECRET
};
const requestHeaders = {
  "Content-Type": "application/x-www-form-urlencoded"
};
const requestBody = new URLSearchParams(requestBodyJson).toString();
const options = {
  method: 'POST',
  url: 'https://api.phonepe.com/apis/identity-manager/v1/oauth/token',
  headers: requestHeaders,
	data: requestBody
};
  const body = new URLSearchParams({
    client_version: 1,
    grant_type: "client_credentials"
  }).toString();
  try{
      let res  = await axios.request(options)
      return res.data.access_token;
  }catch(err){
      console.error("💥 Token Error:", err.response?.data || err.message);
      throw new Error(err.response?.data || err.message);
  }

}

// ---- CREATE PAYMENT ----
app.post("/pay", async (req, res) => {
  try {
    const { amount, userId, courseId, redirectUrl,orderId } = req.body;

    // const orderId = "ORDER_" + Date.now();
    const token = await getAccessToken();

    const body = {
      merchantOrderId: orderId,  
      amount: amount * 100,
      expireAfter: 1200,
      metaInfo: {
        userId,
        courseId
      },
      paymentFlow: {
        type: "PG_CHECKOUT",
        message: "Course Payment",
        merchantUrls: {
          redirectUrl // PhonePe returns user here
        }
      }
    };

    const create = await axios.post(
      `${BASE_URL}/checkout/v2/pay`,
      body,
      {
        headers: {
          Authorization: `O-Bearer ${token}`,
          "Content-Type": "application/json"
        }
      }
    );


    return res.json({
      success: true,
      redirectUrl: create.data.redirectUrl,
      orderId
    });

  } catch (err) {
    console.error("💥 Error:", err.response?.data || err.message);
    return res.status(500).json({
      success: false,
      message: err.response?.data || err.message
    });
  }
});

// ---- CHECK ORDER STATUS ----
app.get("/check/:orderId", async (req, res) => {
  try {
    const { orderId } = req.params;
    const token = await getAccessToken();
    console.log("💡 Checking status for Order ID:", orderId);
    const statusRes = await axios.get(
      `${BASE_URL}/checkout/v2/order/${orderId}/status`,
      {
        headers: { Authorization: `O-Bearer ${token}` }
      }
    );
    console.log("💡 Status Response:", statusRes);
    return res.json(statusRes.data || statusRes.data);

  } catch (err) {
    console.error("💥 Status Error:", err.response?.data || err.message);
    return res.status(500).json({
      success: false,
      message: err.response?.data || err.message
    });
  }
});

app.listen(4000, () =>
  console.log("🚀 PhonePe PG Server running @ http://localhost:4000")
);
