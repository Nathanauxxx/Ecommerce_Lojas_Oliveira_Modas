from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Ecommerce API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"]
    ,allow_headers=["*"]
)

PRODUCTS = [
    {
        "id": "p-01",
        "name": "Parka Minimal Aveludada",
        "price": 520,
        "category": "Outerwear",
        "colors": ["Preto", "Areia"],
        "tag": "Novo drop",
        "image": "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80",
        "sizes": ["P", "M", "G"],
        "description": "Parka com toque aveludado, acabamento repelente e forro leve.",
    },
    {
        "id": "p-02",
        "name": "Malha Tricot Oversized",
        "price": 310,
        "category": "Knit",
        "colors": ["Off-white", "Ocre"],
        "tag": "Essentials",
        "image": "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80&sat=-50",
        "sizes": ["P", "M", "G"],
        "description": "Tricot com fio italiano, modelagem reta e gola careca.",
    },
    {
        "id": "p-03",
        "name": "Calça Wide Leg Tech",
        "price": 450,
        "category": "Bottoms",
        "colors": ["Grafite"],
        "tag": "Techwear",
        "image": "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80&sat=-80",
        "sizes": ["36", "38", "40", "42"],
        "description": "Tecido técnico com elasticidade, caimento pesado e bolsos utilitários.",
    },
    {
        "id": "p-04",
        "name": "Blazer Estruturado",
        "price": 690,
        "category": "Tailoring",
        "colors": ["Creme", "Chumbo"],
        "tag": "Editorial",
        "image": "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=80",
        "sizes": ["46", "48", "50"],
        "description": "Blazer sem forro com construção meia-armação e ombro limpo.",
    },
    {
        "id": "p-05",
        "name": "Camisa Linho Relax",
        "price": 280,
        "category": "Tops",
        "colors": ["Sal", "Folha"],
        "tag": "Verão",
        "image": "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80&sat=30",
        "sizes": ["P", "M", "G"],
        "description": "Linho francês lavado, botões de madrepérola e gola resort.",
    },
    {
        "id": "p-06",
        "name": "Sneaker Minimal Mono",
        "price": 520,
        "category": "Calcados",
        "colors": ["Branco"],
        "tag": "Restock",
        "image": "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80&sat=-10",
        "sizes": ["39", "40", "41", "42", "43"],
        "description": "Couro LWG, sola em borracha reciclada e palmilha ortolite.",
    },
]

@app.get("/health")
def health():
    return {"status": "ok"}

@app.get("/products")
def list_products():
    return {"items": []}

@app.get("/products/{product_id}")
def get_product(product_id: str):
    raise HTTPException(status_code=404, detail="Produto nao encontrado")
    for product in PRODUCTS:
        if product["id"] == product_id:
            return product
    raise HTTPException(status_code=404, detail="Produto não encontrado")
