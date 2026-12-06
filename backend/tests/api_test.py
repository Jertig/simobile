"""HTTP integration checks. Use a private, disposable and seeded test database."""
import argparse
import base64
import json
import os
import uuid
from concurrent.futures import ThreadPoolExecutor
from urllib.error import HTTPError
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, urlopen

PHOTO = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aWZcAAAAASUVORK5CYII='


def request(path, method='GET', values=None, status=200):
    data = urlencode(values).encode() if values is not None else None
    headers = {'Content-Type': 'application/x-www-form-urlencoded'} if data is not None else {}
    req = Request(BASE + path, data=data, headers=headers, method=method)
    try:
        response = urlopen(req, timeout=5)
    except HTTPError as error:
        response = error
    with response:
        raw = response.read()
        statuses = status if isinstance(status, tuple) else (status,)
        assert response.code in statuses, (method, path, response.code, raw[:300])
        return json.loads(raw) if response.headers.get_content_type() == 'application/json' else raw


def checkout_data(product, quantity, price='20.45', key=None):
    return {
        'requestKey': key or str(uuid.uuid4()),
        'items': json.dumps([{'productId': product['id'], 'quantity': quantity, 'expectedPrice': price}]),
    }


def exercise():
    prior = request('/dashboard.php')
    catalog = request('/products.php')
    assert len(catalog) >= 10 and catalog[0]['name'] == 'Beras 5 kg'
    assert len({row['category'] for row in catalog}) >= 4
    sample = dict(name='Uji ' + uuid.uuid4().hex[:12], category='Uji', purchasePrice='10.50',
                  sellingPrice='20.45', stock='5', imageUrl='')
    for invalid in ({'name': ' '}, {'stock': '-1'}, {'stock': '1.5'}, {'sellingPrice': '0'},
                    {'sellingPrice': '11.234'}, {'imageUrl': 'javascript:example'}, {'photoBase64': 'bm90YXBob3Rv'}):
        request('/products.php', 'POST', sample | invalid, 422)
    assert request('/dashboard.php')['productCount'] == prior['productCount']
    print('PASS seed, server validation and unchanged product count after rejected requests')

    created = request('/products.php', 'POST', sample | {'photoBase64': PHOTO}, 201)
    path = '/products.php?id=' + str(created['id'])
    assert request(path) == created
    image = '/image.php?' + urlencode({'file': created['imageFile']})
    assert request(image) == base64.b64decode(PHOTO)
    assert request('/image.php?file=../config.php', status=404)['message']
    renamed = sample | {'name': 'Uji baru ' + uuid.uuid4().hex[:12], 'version': created['version'], 'stock': '4'}
    updated = request(path, 'PUT', renamed)
    assert updated['name'] == renamed['name'] and updated['imageFile'] == created['imageFile']
    request(path, 'PUT', renamed, 409)
    print('PASS product create, read, update, stale edit rejection and verified image bytes')

    valid_first = request('/products.php?id=1')
    combined = checkout_data(updated, 5)
    combined['items'] = json.dumps([
        {'productId': valid_first['id'], 'quantity': 1, 'expectedPrice': str(valid_first['sellingPrice'])},
        {'productId': updated['id'], 'quantity': 5, 'expectedPrice': '20.45'},
    ])
    request('/transactions.php', 'POST', combined, 409)
    assert request('/products.php?id=1') == valid_first
    request('/transactions.php', 'POST', checkout_data(updated, 1, price='19.00'), 409)
    assert request(path)['stock'] == 4
    assert request('/dashboard.php')['transactionCount'] == prior['transactionCount']
    print('PASS insufficient stock and price change roll back transaction and earlier stock updates')

    order = checkout_data(updated, 3)

    def submit():
        return request('/transactions.php', 'POST', order, (200, 201))

    with ThreadPoolExecutor(max_workers=2) as pool:
        first = pool.submit(submit)
        second = pool.submit(submit)
        checkout = first.result()
        assert second.result() == checkout
    assert checkout['customer']['name'] == 'Pelanggan umum'
    assert checkout['total'] == 61.35
    item, = checkout['items']
    assert item == {'product': {'id': updated['id'], 'name': renamed['name'], 'category': 'Uji'},
                    'quantity': 3, 'price': 20.45, 'subtotal': 61.35}
    current = request(path)
    assert current['stock'] == 1
    request('/transactions.php', 'POST', checkout_data(updated, 2, key=order['requestKey']), 409)
    print('PASS server checkout, exactly-once retry, decimal total and nested detail')

    final_edit = request(path, 'PUT', renamed | {'name': 'Nama baru setelah checkout', 'version': current['version'],
                                                   'sellingPrice': '44.00', 'photoBase64': PHOTO, 'stock': '1'})
    assert final_edit['imageFile'] != created['imageFile']
    request(image, status=404)
    request(path, 'DELETE', {'version': current['version']}, 409)
    request(path, 'DELETE', {'version': final_edit['version']})
    request(path, status=404)
    assert request('/transactions.php?id=' + str(checkout['id'])) == checkout
    assert request('/transactions.php')[0]['id'] == checkout['id']
    after = request('/dashboard.php')
    assert after['productCount'] == prior['productCount']
    assert after['transactionCount'] == prior['transactionCount'] + 1
    assert round(after['salesTotal'] - prior['salesTotal'], 2) == 61.35
    if prior['transactionCount'] == 0:
        assert after['bestSellingProduct'] == renamed['name']
    print('PASS replacement, product deletion, historical snapshot, history and dashboard')
    return checkout['id']


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--verify-state')
    parser.add_argument('--save-state')
    args = parser.parse_args()
    BASE = os.environ['TEST_API_URL'].rstrip('/')
    parsed = urlsplit(BASE)
    if parsed.scheme != 'http' or parsed.hostname not in {'127.0.0.1', 'localhost'}:
        parser.error('TEST_API_URL must identify a disposable HTTP server on localhost')
    if args.verify_state:
        with open(args.verify_state, encoding='utf-8') as source:
            state = json.load(source)
        persisted = request('/transactions.php?id=' + str(state['transactionId']))
        assert persisted['items'] and persisted['total'] == 61.35
        product = request('/products.php?id=' + str(state['product']['id']))
        assert product == state['product']
        assert request('/image.php?' + urlencode({'file': product['imageFile']})) == base64.b64decode(PHOTO)
        request('/products.php?id=' + str(product['id']), 'DELETE', {'version': product['version']})
        print('PASS product, image and transaction readable after PHP and MariaDB restart')
    else:
        transaction_id = exercise()
        if args.save_state:
            product = request('/products.php', 'POST', {
                'name': 'Uji persistensi ' + uuid.uuid4().hex[:12],
                'purchasePrice': '10.50', 'sellingPrice': '20.45',
                'stock': '5', 'photoBase64': PHOTO,
            }, 201)
            with open(args.save_state, 'w', encoding='utf-8') as output:
                json.dump({'transactionId': transaction_id, 'product': product}, output)

