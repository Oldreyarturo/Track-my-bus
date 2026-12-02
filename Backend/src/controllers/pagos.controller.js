// src/controllers/pagos.controller.js
// Crea PaymentIntents calculando el monto desde la tabla rutas en el servidor
// y descifra referencias de Stripe guardadas con AES-256-GCM.

import Stripe from 'stripe';
import pool   from '../config/db.js';
import { decrypt } from '../utils/crypto.js';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

export async function crearPaymentIntent(req, res, next) {
  const { ruta_id, monto: montoCliente, ruta_nombre } = req.body;
  try {
    let montoFinal = Number(montoCliente);
    let descripcionRuta = ruta_nombre || 'Track My Bus';

    if (ruta_id) {
      const [[ruta]] = await pool.query(
        'SELECT nombre, precio FROM rutas WHERE id = ? AND activo = 1',
        [ruta_id]
      );
      if (!ruta) return res.status(404).json({ error: 'Ruta no encontrada o inactiva' });
      montoFinal = Number(ruta.precio);
      descripcionRuta = ruta.nombre;
    }

    if (!Number.isFinite(montoFinal) || montoFinal <= 0)
      return res.status(400).json({ error: 'ruta_id o monto valido es requerido' });

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(montoFinal * 100),
      currency: 'mxn',
      description: `Boleto estudiantil - ${descripcionRuta}`,
      metadata: {
        usuario_id: String(req.user.id),
        ...(ruta_id ? { ruta_id: String(ruta_id) } : {}),
      },
      automatic_payment_methods: { enabled: true },
    });

    res.json({
      clientSecret:    paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      monto:           montoFinal,
    });
  } catch (err) {
    next(err);
  }
}

export async function obtenerReferencia(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT referencia FROM pagos WHERE id = ? AND usuario_id = ?',
      [req.params.id, req.user.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Pago no encontrado' });
    res.json({ referencia: decrypt(rows[0].referencia) });
  } catch (err) {
    next(err);
  }
}
