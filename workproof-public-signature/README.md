# Workproof Public Signature

Proyecto React + Vite en JavaScript para que un cliente abra un enlace público, revise la orden/evidencias y firme desde celular.

## URL esperada

```txt
/public/orders/:order_id/signature?token=:token
```

Ejemplo:

```txt
/public/orders/a0b53b01-c0fc-4a39-b6bc-05f4faa3dbad/signature?token=3e2f15b7-17e8-4967-b959-b96bb55b36e3
```

## Endpoints usados

- `GET /orders/{order_id}/public?token={token}`
- `POST /orders/{order_id}/public-signature?token={token}` con `multipart/form-data`

El `POST` manda:

- `payload`: JSON string con `signature_text` y `metadata`.
- `files`: PNG de la firma dibujada.

## Correr

```bash
npm install
cp .env.example .env
npm run dev
```

## Build

```bash
npm run build
npm run preview
```
