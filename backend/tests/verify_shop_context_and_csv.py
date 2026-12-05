import sys
import os
backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
sys.path.insert(0, backend_dir)
sys.path.insert(0, root_dir)

from fastapi.testclient import TestClient
from app.main import app
from app.db.database import SessionLocal
from app.db.models import Shop, Product
from app.routers.shop_auth import create_access_token
from app.routers.shop_inventory import HEADER_MAPPINGS

db = SessionLocal()
client = TestClient(app)

print('=== 1. AUDIT OF SHOP 5 & 1 IN DATABASE ===')
shop5 = db.query(Shop).filter(Shop.id == 5).first()
shop1 = db.query(Shop).filter(Shop.id == 1).first()
print(f'Shop 5: id={shop5.id}, name={shop5.shop_name}, email={shop5.email}')
print(f'Shop 1: id={shop1.id}, name={shop1.shop_name}, email={shop1.email}')

shop5_prods = db.query(Product).filter(Product.shop_id == 5).all()
print(f'Total products for Shop 5: {len(shop5_prods)}')
for p in shop5_prods:
    if p.id in range(74, 89):
        print(f'  ID {p.id}: model={p.product_id}, brand={p.brand}, name={p.name}, price={p.price}, shape={p.shape}')

shop1_prods = db.query(Product).filter(Product.shop_id == 1).all()
print(f'Total products for Shop 1: {len(shop1_prods)}')

print('\n=== 2. TEST ENDPOINTS WITHOUT AUTH (NO SILENT FALLBACK TO SHOP 1) ===')
res_no_auth_prods = client.get('/api/shop/products')
print(f'GET /api/shop/products (no auth) -> status: {res_no_auth_prods.status_code}, detail: {res_no_auth_prods.json()}')
assert res_no_auth_prods.status_code == 401, 'Should fail with 401'

res_no_auth_stats = client.get('/api/shop/dashboard/stats')
print(f'GET /api/shop/dashboard/stats (no auth) -> status: {res_no_auth_stats.status_code}, detail: {res_no_auth_stats.json()}')
assert res_no_auth_stats.status_code == 401, 'Should fail with 401'

res_invalid_auth = client.get('/api/shop/products', headers={'Authorization': 'Bearer invalidtoken123'})
print(f'GET /api/shop/products (invalid token) -> status: {res_invalid_auth.status_code}, detail: {res_invalid_auth.json()}')
assert res_invalid_auth.status_code == 401, 'Should fail with 401'

print('\n=== 3. TEST SHOP 5 AUTHENTICATION & INVENTORY ISOLATION ===')
token5 = create_access_token({'sub': str(shop5.id), 'role': 'shop_owner', 'shop_id': shop5.id})
res_shop5 = client.get('/api/shop/products', headers={'Authorization': f'Bearer {token5}'})
print(f'GET /api/shop/products (Shop 5) -> status: {res_shop5.status_code}')
data5 = res_shop5.json()
print(f'Shop 5 response shop_id: {data5.get("shop_id")}, shop_name: {data5.get("shop_name")}, total: {data5.get("total")}')
assert data5.get('shop_id') == 5
assert data5.get('total') == 16
for p in data5.get('products', []):
    assert p.get('shop_id') == 5, f'Product {p.get("id")} does not belong to shop 5!'
print('Shop 5 inventory verified: exactly 16 products, all shop_id == 5.')

print('\n=== 4. TEST SHOP 1 AUTHENTICATION & INVENTORY ISOLATION ===')
token1 = create_access_token({'sub': str(shop1.id), 'role': 'shop_owner', 'shop_id': shop1.id})
res_shop1 = client.get('/api/shop/products', headers={'Authorization': f'Bearer {token1}'})
print(f'GET /api/shop/products (Shop 1) -> status: {res_shop1.status_code}')
data1 = res_shop1.json()
print(f'Shop 1 response shop_id: {data1.get("shop_id")}, shop_name: {data1.get("shop_name")}, total: {data1.get("total")}')
assert data1.get('shop_id') == 1
assert data1.get('total') == 70
for p in data1.get('products', []):
    assert p.get('shop_id') == 1, f'Product {p.get("id")} does not belong to shop 1!'
print('Shop 1 inventory verified: exactly 70 products, all shop_id == 1.')

print('\n=== 5. TEST CSV HEADER PARSING LOGIC IN ROUTER ===')
test_headers = [
    'Brand Name', 'Product Name', 'Frame Model', 'Description', 'Price',
    'Material', 'Colour', 'Frame Shape', 'Frame Dimensions',
    'Lens Width (mm)', 'Bridge Width (mm)', 'Temple Length (mm)',
    'Stock Quantity', 'Product Image Reference'
]

mapped = {}
for h in test_headers:
    nh = h.lower().replace(' ', '').replace('_', '').replace('-', '').replace('(mm)', '')
    for field, valid_tokens in HEADER_MAPPINGS.items():
        if nh in valid_tokens:
            mapped[field] = h
            break

print('Header Mappings from verified 14-column template:')
for k, v in mapped.items():
    print(f'  {k} -> "{v}"')

assert mapped.get('brand') == 'Brand Name', f'brand mapped to {mapped.get("brand")}'
assert mapped.get('name') == 'Product Name', f'name mapped to {mapped.get("name")}'
assert mapped.get('pid') == 'Frame Model', f'pid mapped to {mapped.get("pid")}'
print('CSV Header exact matching logic verified perfectly!')
db.close()
print('\nALL VERIFICATION CHECKS PASSED!')
