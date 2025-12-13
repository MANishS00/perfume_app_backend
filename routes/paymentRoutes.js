const express = require('express');
const router = express.Router();
const Order = require('../models/Order');

// Payment page that opens Razorpay Checkout in browser/WebView
router.get('/:orderId', async (req, res) => {
  try {
    const orderId = req.params.orderId;
    const order = await Order.findOne({ order_id: orderId }).lean();
    if (!order) return res.status(404).send('Order not found');

    const amount = order.payment && order.payment.amount ? Math.round(order.payment.amount * 100) : 0;
    const currency = order.payment && order.payment.currency ? order.payment.currency : 'INR';
    const razorpayOrderId = order.payment && order.payment.razorpay_order_id ? order.payment.razorpay_order_id : '';
    const key = process.env.RAZORPAY_KEY_ID || '';
    const name = 'Perfume Store';
    const description = `Order ${order.order_id}`;
    const prefillEmail = (order.user && order.user.email) || '';

    // success and fail redirect URLs (can be extended to accept query params)
    const successUrl = `${req.protocol}://${req.get('host')}/payment-success?order=${encodeURIComponent(order.order_id)}`;
    const failUrl = `${req.protocol}://${req.get('host')}/payment-fail?order=${encodeURIComponent(order.order_id)}`;

    const html = `<!doctype html>
<html>
<head><meta charset="utf-8"><title>Pay ${order.order_id}</title></head>
<body>
  <h3>Processing payment for ${order.order_id}</h3>
  <button id="payBtn">Pay Now</button>
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  <script>
    const options = {
      key: '${key}',
      amount: ${amount},
      currency: '${currency}',
      name: '${name}',
      description: '${description}',
      order_id: '${razorpayOrderId}',
      prefill: { email: '${prefillEmail}' },
      handler: function (response){
        // notify server about successful payment
        fetch('/api/orders/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderId: '${order.order_id}', status: 'paid', method: 'razorpay', transaction_id: response.razorpay_payment_id, paid_at: new Date().toISOString() })
        }).then(()=>{
          window.location.href = '${successUrl}';
        }).catch(()=>{ window.location.href = '${failUrl}'; });
      },
      modal: { ondismiss: function(){ window.location.href = '${failUrl}'; } }
    };
    document.getElementById('payBtn').addEventListener('click', function(e){ var r = new Razorpay(options); r.open(); e.preventDefault(); });
    // Auto open for convenience
    window.onload = function(){ setTimeout(()=>{ try{ new Razorpay(options).open(); }catch(e){} }, 500); };
  </script>
</body>
</html>`;

    res.send(html);
  } catch (e) {
    console.error('payment page error', e && e.message);
    res.status(500).send('Server error');
  }
});

router.get('/success', (req, res) => {
  res.send('<h2>Payment Success</h2><p>Thank you — payment successful.</p>');
});

router.get('/fail', (req, res) => {
  res.send('<h2>Payment Failed</h2><p>The payment was not completed.</p>');
});

module.exports = router;
