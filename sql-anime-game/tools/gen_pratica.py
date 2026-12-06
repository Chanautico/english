#!/usr/bin/env python3
"""Gera o Dojo de Prática: o banco da loja (data/pratica/banco.json) e os
exercícios (data/pratica/exercicios.json).

Cada exercício é escrito UMA vez em SQL com nomes em português; a versão em
inglês é traduzida automaticamente (tabelas, colunas e valores de texto).
Para adicionar exercícios: acrescente linhas X(...) e rode
    python3 tools/gen_pratica.py && npm test
"""
import json, os, re

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'pratica')
os.makedirs(ROOT, exist_ok=True)
T = lambda pt, en: {"pt": pt, "en": en}

# ───────────────────────── Tradução PT → EN ─────────────────────────
IDENT = {
    'clientes': 'customers', 'produtos': 'products', 'fornecedores': 'suppliers', 'pedidos': 'orders',
    'itens_pedido': 'order_items', 'funcionarios': 'employees', 'avaliacoes': 'reviews',
    'nome': 'name', 'cidade': 'city', 'estado': 'state', 'data_cadastro': 'signup_date',
    'categoria': 'category', 'preco': 'price', 'estoque': 'stock', 'fornecedor_id': 'supplier_id',
    'pais': 'country', 'cliente_id': 'customer_id', 'data_pedido': 'order_date', 'frete': 'shipping',
    'cupom': 'coupon', 'pedido_id': 'order_id', 'produto_id': 'product_id', 'quantidade': 'quantity',
    'preco_unit': 'unit_price', 'cargo': 'role', 'departamento': 'department', 'salario': 'salary',
    'comissao': 'commission', 'gerente_id': 'manager_id', 'data_admissao': 'hire_date', 'nota': 'rating',
    'comentario': 'comment',
    # apelidos usados nas respostas
    'total_gasto': 'total_spent', 'qtd_pedidos': 'order_count', 'faturamento': 'revenue', 'media': 'average',
    'subtotal': 'subtotal', 'valor_estoque': 'stock_value', 'faixa': 'tier', 'situacao': 'situation',
    'preco_final': 'final_price', 'gerente': 'manager', 'ano': 'year', 'mes': 'month', 'posicao': 'position',
    'acumulado': 'running_total', 'anterior': 'previous', 'qtd': 'qty', 'nome_maiusculo': 'upper_name',
    'tamanho': 'name_length', 'salario_anual': 'annual_salary', 'local': 'place', 'contato': 'contact',
    'nivel': 'level', 'diferenca': 'difference', 'ranking': 'ranking', 'vendidos': 'units_sold',
    'clientes_vip': 'vip_customers', 'promocoes': 'promotions', 'resumo_pedidos': 'order_summary',
    'idx_produtos_categoria': 'idx_products_category', 'idx_pedidos_cliente': 'idx_orders_customer',
    'idx_clientes_email': 'idx_customers_email', 'idx_itens_pedido_produto': 'idx_order_items_product',
    'vw_produtos_ativos': 'vw_active_products', 'vw_vendas_categoria': 'vw_sales_by_category',
    'vw_clientes_sp': 'vw_customers_sp', 'cupons': 'coupons', 'codigo': 'code', 'desconto': 'discount',
    'validade': 'valid_until', 'enderecos': 'addresses', 'rua': 'street', 'cep': 'zip_code',
    'telefone': 'phone', 'ativo': 'active', 'log_precos': 'price_log', 'preco_antigo': 'old_price',
    'preco_novo': 'new_price', 'arquivo_pedidos': 'order_archive', 'nota_media': 'avg_rating',
    'percentual': 'percentage', 'vendedor': 'salesperson', 'antes_jogos': 'before_games', 'caros': 'pricey', 'fat': 'rev', 'sub': 'sub', 'comp': 'bought', 'linha': 'row_num', 'categoria_anterior': 'previous_category',
}
LIT = {
    'Livros': 'Books', 'Eletronicos': 'Electronics', 'Jogos': 'Games', 'Casa': 'Home', 'Moda': 'Fashion',
    'entregue': 'delivered', 'enviado': 'shipped', 'pendente': 'pending', 'cancelado': 'cancelled',
    'Diretor': 'Director', 'Gerente': 'Manager', 'Vendedor': 'Salesperson', 'Analista': 'Analyst', 'Estagiario': 'Intern',
    'Diretoria': 'Board', 'Vendas': 'Sales', 'TI': 'IT', 'Financeiro': 'Finance',
    'Brasil': 'Brazil', 'China': 'China', 'Japao': 'Japan', 'Italia': 'Italy', 'EUA': 'USA',
    'Otimo': 'Great', 'Bom': 'Good', 'Ruim': 'Bad', 'Excelente': 'Excellent', 'Regular': 'Okay',
    'Livro de SQL': 'SQL Book', 'Romance Estelar': 'Star Romance', 'Atlas do Mundo': 'World Atlas', 'Notebook Pro': 'Pro Laptop',
    'Mouse Sem Fio': 'Wireless Mouse', 'Teclado Mecanico': 'Mechanical Keyboard', 'Monitor 27': '27 Monitor',
    'Jogo de Corrida': 'Racing Game', 'Jogo de Aventura': 'Adventure Game', 'Controle Pro': 'Pro Controller',
    'Luminaria': 'Desk Lamp', 'Jogo de Panelas': 'Cookware Set', 'Cadeira Gamer': 'Gaming Chair', 'Camiseta Basica': 'Basic T-Shirt',
    'Jaqueta Jeans': 'Denim Jacket', 'Tenis Corrida': 'Running Shoes', 'Livro de Python': 'Python Book',
    'Fone Bluetooth': 'Bluetooth Headphones', 'Quebra-Cabeca': 'Jigsaw Puzzle', 'Vaso Decorativo': 'Decorative Vase',
    'Mochila': 'Backpack', 'Caneca': 'Mug', 'Mesa Digital': 'Drawing Tablet',
    # rótulos criados nas respostas
    'barato': 'cheap', 'medio': 'mid', 'caro': 'expensive', 'esgotado': 'sold out', 'disponivel': 'available',
    'baixo': 'low', 'ok': 'ok', 'alto': 'high', 'sem email': 'no email', 'sem comissao': 'no commission',
    'sem cupom': 'no coupon', 'sem frete': 'no shipping', 'retirada': 'pickup', 'sem fornecedor': 'no supplier',
    'cliente': 'customer', 'funcionario': 'employee', 'novo': 'new', 'antigo': 'old', 'positiva': 'positive', 'negativa': 'negative',
    'neutra': 'neutral', 'em andamento': 'in progress', 'finalizado': 'finished', 'acima': 'above', 'abaixo': 'below',
    'sem gerente': 'no manager', 'Sao Paulo': 'Sao Paulo', 'PlayCorp': 'PlayCorp', '+7 days': '+7 days', 'table': 'table', 'view': 'view', 'index': 'index',
    # padrões de LIKE
    '%Livro%': '%Book%', 'Livro%': '%Book', '%Pro%': '%Pro%', '%Jogo de%': '%Game%',
}
# Textos que são iguais nos dois idiomas (nomes de pessoas, cidades, e-mails, datas, códigos).
SAME_RE = re.compile(r"^(%?[A-Z][a-z]+( [A-Z][a-z]+)*%?|[A-Z]{2}|[a-z]+@mail\.com|%@mail\.com|%[a-z]{1,3}%|[a-z]%|%[a-z]|[A-Z]%|%[A-Z]|_%|__|\d{4}(-\d\d){0,2}|%Y|%m|%Y-%m|%d/%m/%Y|\d{4}-\d\d%|%?[A-Z]+%?|_a%|_R|% S%|%a%e|PROMO10|VIP15|BLACK20|NATAL30|[\s\-–/:%.,]*|.*@.*)$")

def tr_sql(sql):
    out, pos = [], 0
    for m in re.finditer(r"'((?:[^']|'')*)'", sql):
        out.append(tr_code(sql[pos:m.start()]))
        v = m.group(1)
        if v in LIT: v = LIT[v]
        elif v in IDENT: v = IDENT[v]
        elif not SAME_RE.match(v): raise SystemExit(f'Valor sem tradução: {v!r} em: {sql}')
        out.append("'" + v + "'"); pos = m.end()
    out.append(tr_code(sql[pos:]))
    return ''.join(out)

def tr_code(code):
    return re.sub(r'\b[A-Za-z_][A-Za-z_0-9]*\b', lambda m: IDENT.get(m.group(0), m.group(0)), code)

def tr_val(v):
    if isinstance(v, str) and v in LIT: return T(v, LIT[v])
    return v

# ───────────────────────── Banco da loja ─────────────────────────
clientes = [
    (1, 'Ana Souza', 'ana@mail.com', 'Sao Paulo', 'SP', '2023-01-15', 1), (2, 'Bruno Lima', None, 'Rio de Janeiro', 'RJ', '2023-02-20', 0),
    (3, 'Carla Dias', 'carla@mail.com', 'Belo Horizonte', 'MG', '2023-03-05', 0), (4, 'Diego Rocha', 'diego@mail.com', 'Curitiba', 'PR', '2023-03-18', 1),
    (5, 'Elisa Melo', None, 'Recife', 'PE', '2023-04-02', 0), (6, 'Fabio Nunes', 'fabio@mail.com', 'Sao Paulo', 'SP', '2023-05-11', 0),
    (7, 'Gabi Torres', 'gabi@mail.com', 'Porto Alegre', 'RS', '2023-06-23', 1), (8, 'Hugo Alves', 'hugo@mail.com', 'Salvador', 'BA', '2023-07-07', 0),
    (9, 'Iara Costa', None, 'Sao Paulo', 'SP', '2023-08-30', 0), (10, 'Joao Pires', 'joao@mail.com', 'Rio de Janeiro', 'RJ', '2023-09-12', 1),
    (11, 'Karen Lopes', 'karen@mail.com', 'Curitiba', 'PR', '2023-10-01', 0), (12, 'Lucas Reis', 'lucas@mail.com', 'Belo Horizonte', 'MG', '2023-11-19', 0),
    (13, 'Marina Faria', None, 'Recife', 'PE', '2024-01-08', 0), (14, 'Nelson Prado', 'nelson@mail.com', 'Sao Paulo', 'SP', '2024-02-14', 1),
    (15, 'Olivia Ramos', 'olivia@mail.com', 'Salvador', 'BA', '2024-03-03', 0), (16, 'Paulo Vieira', 'paulo@mail.com', 'Porto Alegre', 'RS', '2024-04-21', 0),
    (17, 'Quesia Moura', None, 'Sao Paulo', 'SP', '2024-05-09', 0), (18, 'Rafael Gomes', 'rafael@mail.com', 'Rio de Janeiro', 'RJ', '2024-06-17', 0),
    (19, 'Sara Freitas', 'sara@mail.com', 'Curitiba', 'PR', '2024-07-29', 1), (20, 'Tiago Barros', 'tiago@mail.com', 'Manaus', 'AM', '2024-08-05', 0),
]
fornecedores = [(1, 'Editora Sol', 'Brasil'), (2, 'TechNova', 'China'), (3, 'GameWorks', 'Japao'), (4, 'CasaBela', 'Brasil'), (5, 'ModaPrime', 'Italia'), (6, 'ByteHouse', 'EUA')]
produtos = [
    (1, 'Livro de SQL', 'Livros', 89.9, 30, 1), (2, 'Romance Estelar', 'Livros', 45.0, 12, 1), (3, 'Atlas do Mundo', 'Livros', 120.0, 5, 1),
    (4, 'Notebook Pro', 'Eletronicos', 4500.0, 8, 2), (5, 'Mouse Sem Fio', 'Eletronicos', 79.9, 50, 2), (6, 'Teclado Mecanico', 'Eletronicos', 299.0, 0, 2),
    (7, 'Monitor 27', 'Eletronicos', 1599.0, 7, 2), (8, 'Jogo de Corrida', 'Jogos', 199.9, 25, 3), (9, 'Jogo de Aventura', 'Jogos', 249.9, 0, 3),
    (10, 'Controle Pro', 'Jogos', 349.0, 15, 3), (11, 'Luminaria', 'Casa', 129.0, 20, 4), (12, 'Jogo de Panelas', 'Casa', 599.0, 4, 4),
    (13, 'Cadeira Gamer', 'Casa', 1299.0, 3, None), (14, 'Camiseta Basica', 'Moda', 49.9, 100, 5), (15, 'Jaqueta Jeans', 'Moda', 259.9, 10, 5),
    (16, 'Tenis Corrida', 'Moda', 399.9, 0, 5), (17, 'Livro de Python', 'Livros', 99.9, 18, 1), (18, 'Fone Bluetooth', 'Eletronicos', 199.0, 22, 2),
    (19, 'Quebra-Cabeca', 'Jogos', 59.9, 40, None), (20, 'Vaso Decorativo', 'Casa', 89.0, 9, 4),
]
pedidos = [
    (1, 1, '2024-01-05', 'entregue', 15.0, None), (2, 2, '2024-01-12', 'entregue', 20.0, 'PROMO10'), (3, 3, '2024-01-20', 'cancelado', None, None),
    (4, 1, '2024-02-02', 'entregue', 0.0, 'VIP15'), (5, 4, '2024-02-14', 'entregue', 25.0, None), (6, 5, '2024-02-28', 'enviado', 18.0, None),
    (7, 6, '2024-03-03', 'entregue', 12.0, None), (8, 7, '2024-03-15', 'entregue', 0.0, 'VIP15'), (9, 8, '2024-03-22', 'pendente', None, None),
    (10, 10, '2024-04-01', 'entregue', 22.0, 'PROMO10'), (11, 1, '2024-04-10', 'entregue', 15.0, None), (12, 11, '2024-04-18', 'cancelado', None, None),
    (13, 12, '2024-05-05', 'entregue', 19.0, None), (14, 14, '2024-05-20', 'entregue', 0.0, 'BLACK20'), (15, 3, '2024-06-01', 'enviado', 14.0, None),
    (16, 15, '2024-06-11', 'entregue', 30.0, None), (17, 16, '2024-06-25', 'pendente', None, None), (18, 2, '2024-07-04', 'entregue', 20.0, None),
    (19, 18, '2024-07-19', 'entregue', 17.0, 'PROMO10'), (20, 19, '2024-08-02', 'entregue', 0.0, 'VIP15'), (21, 4, '2024-08-15', 'cancelado', None, None),
    (22, 7, '2024-09-01', 'entregue', 0.0, None), (23, 10, '2024-09-17', 'enviado', 22.0, None), (24, 13, '2024-10-03', 'entregue', 16.0, None),
    (25, 14, '2024-10-21', 'entregue', 0.0, 'BLACK20'), (26, 1, '2024-12-05', 'pendente', None, None), (27, 6, '2024-11-29', 'entregue', 12.0, 'BLACK20'),
    (28, 17, '2024-12-10', 'entregue', 21.0, None), (29, 19, '2024-12-15', 'enviado', 0.0, None), (30, 5, '2024-12-22', 'entregue', 18.0, 'PROMO10'),
]
precos = {p[0]: p[3] for p in produtos}
itens, iid = [], 1
for pid_ in range(1, 31):
    for k in range(1 + pid_ % 3):
        prod = (pid_ * 7 + k * 5) % 20 + 1
        while prod in (13, 20): prod = prod % 20 + 1
        itens.append((iid, pid_, prod, 1 + (pid_ + k) % 3, precos[prod])); iid += 1
funcionarios = [
    (1, 'Marta Silva', 'Diretor', 'Diretoria', 25000, None, None, '2015-03-01'), (2, 'Renato Cruz', 'Gerente', 'Vendas', 12000, None, 1, '2017-06-12'),
    (3, 'Paula Mendes', 'Gerente', 'TI', 13500, None, 1, '2016-09-05'), (4, 'Igor Santos', 'Vendedor', 'Vendas', 4500, 0.05, 2, '2020-01-10'),
    (5, 'Lia Castro', 'Vendedor', 'Vendas', 4800, 0.07, 2, '2019-11-03'), (6, 'Caio Pinto', 'Analista', 'TI', 7800, None, 3, '2021-04-19'),
    (7, 'Duda Leal', 'Analista', 'TI', 14200, None, 3, '2018-08-27'), (8, 'Enzo Ramos', 'Estagiario', 'TI', 2000, None, 6, '2024-02-01'),
    (9, 'Flora Neves', 'Gerente', 'Financeiro', 12500, None, 1, '2016-02-15'), (10, 'Gil Moraes', 'Analista', 'Financeiro', 7000, None, 9, '2022-07-07'),
    (11, 'Helo Batista', 'Vendedor', 'Vendas', 5200, 0.06, 2, '2021-09-30'), (12, 'Ivo Teles', 'Estagiario', 'Vendas', 1800, None, 4, '2024-05-20'),
]
avaliacoes = [
    (1, 1, 1, 5, 'Excelente'), (2, 1, 3, 4, 'Bom'), (3, 4, 4, 5, 'Otimo'), (4, 5, 2, 3, None), (5, 8, 7, 5, 'Excelente'),
    (6, 8, 10, 4, 'Bom'), (7, 10, 6, 2, 'Ruim'), (8, 14, 14, 4, None), (9, 2, 5, 3, 'Regular'), (10, 7, 1, 5, 'Otimo'),
    (11, 11, 12, 4, 'Bom'), (12, 17, 19, 5, 'Excelente'), (13, 18, 18, 1, 'Ruim'), (14, 3, 13, 4, None), (15, 12, 15, 3, 'Regular'),
    (16, 15, 16, 4, 'Bom'), (17, 5, 11, 2, 'Ruim'), (18, 8, 1, 5, None), (19, 6, 4, 4, 'Bom'), (20, 19, 8, 5, 'Excelente'),
    (21, 9, 10, 3, None), (22, 16, 17, 4, 'Bom'), (23, 4, 19, 4, 'Otimo'), (24, 1, 14, 5, 'Excelente'), (25, 18, 2, 2, 'Ruim'), (26, 13, 9, 4, 'Bom'),
]

def col(pt, tipo, nota=None):
    c = {"nome": T(pt, IDENT.get(pt, pt)), "tipo": tipo}
    if nota: c["nota"] = T(*nota)
    return c
def tab(pt, desc, cols, rows):
    return {"nome": T(pt, IDENT[pt]), "descricao": T(*desc), "colunas": cols, "linhas": [[tr_val(v) for v in r] for r in rows]}

banco = {"titulo": T("Loja Dataia", "Dataia Store"), "tabelas": [
    tab('clientes', ("Clientes da loja online. email pode ser NULL.", "Online store customers. email may be NULL."),
        [col('id', 'INTEGER'), col('nome', 'VARCHAR'), col('email', 'VARCHAR', ("pode ser NULL", "may be NULL")), col('cidade', 'VARCHAR'), col('estado', 'VARCHAR', ("UF: 'SP', 'RJ'...", "state code: 'SP', 'RJ'...")), col('data_cadastro', 'DATE'), col('vip', 'INTEGER', ("1 = sim, 0 = não", "1 = yes, 0 = no"))], clientes),
    tab('fornecedores', ("Fornecedores dos produtos.", "Product suppliers."), [col('id', 'INTEGER'), col('nome', 'VARCHAR'), col('pais', 'VARCHAR')], fornecedores),
    tab('produtos', ("Catálogo. fornecedor_id → fornecedores.id (pode ser NULL).", "Catalog. supplier_id → suppliers.id (may be NULL)."),
        [col('id', 'INTEGER'), col('nome', 'VARCHAR'), col('categoria', 'VARCHAR', ("'Livros', 'Eletronicos', 'Jogos', 'Casa', 'Moda'", "'Books', 'Electronics', 'Games', 'Home', 'Fashion'")), col('preco', 'DOUBLE'), col('estoque', 'INTEGER'), col('fornecedor_id', 'INTEGER', ("→ fornecedores.id", "→ suppliers.id"))], produtos),
    tab('pedidos', ("Pedidos. frete NULL = retirada na loja; cupom quase sempre NULL.", "Orders. shipping NULL = store pickup; coupon is usually NULL."),
        [col('id', 'INTEGER'), col('cliente_id', 'INTEGER', ("→ clientes.id", "→ customers.id")), col('data_pedido', 'DATE'), col('status', 'VARCHAR', ("'entregue', 'enviado', 'pendente', 'cancelado'", "'delivered', 'shipped', 'pending', 'cancelled'")), col('frete', 'DOUBLE', ("pode ser NULL", "may be NULL")), col('cupom', 'VARCHAR', ("pode ser NULL", "may be NULL"))], pedidos),
    tab('itens_pedido', ("Itens de cada pedido.", "Items of each order."),
        [col('id', 'INTEGER'), col('pedido_id', 'INTEGER', ("→ pedidos.id", "→ orders.id")), col('produto_id', 'INTEGER', ("→ produtos.id", "→ products.id")), col('quantidade', 'INTEGER'), col('preco_unit', 'DOUBLE', ("preço pago por unidade", "price paid per unit"))], itens),
    tab('funcionarios', ("Funcionários. gerente_id aponta para outro funcionário; comissao só para vendedores.", "Employees. manager_id points to another employee; commission only for salespeople."),
        [col('id', 'INTEGER'), col('nome', 'VARCHAR'), col('cargo', 'VARCHAR'), col('departamento', 'VARCHAR'), col('salario', 'INTEGER'), col('comissao', 'DOUBLE', ("pode ser NULL", "may be NULL")), col('gerente_id', 'INTEGER', ("→ funcionarios.id (NULL = diretora)", "→ employees.id (NULL = director)")), col('data_admissao', 'DATE')], funcionarios),
    tab('avaliacoes', ("Avaliações de produtos (nota de 1 a 5).", "Product reviews (rating 1 to 5)."),
        [col('id', 'INTEGER'), col('produto_id', 'INTEGER'), col('cliente_id', 'INTEGER'), col('nota', 'INTEGER'), col('comentario', 'VARCHAR', ("pode ser NULL", "may be NULL"))], avaliacoes),
]}

# ───────────────────────── Temas ─────────────────────────
TOPICOS = []
def topico(id, icone, pt, en, dpt, den, tags, dica_pt, dica_en):
    TOPICOS.append({"id": id, "icone": icone, "titulo": T(pt, en), "descricao": T(dpt, den), "tags": tags, "dica": T(dica_pt, dica_en)})

EX = []
_cur = {'t': None}
def tema(*a):
    topico(*a); _cur['t'] = a[0]
def X(nivel, pt, en, sql, ordenado=False, verificar=None, preparo=None, exige=None):
    n = sum(1 for e in EX if e['topico'] == _cur['t'] and e['nivel'] == nivel) + 1
    e = {"id": f"{_cur['t']}-{nivel}{n}", "topico": _cur['t'], "nivel": nivel, "enunciado": T(pt, en),
         "gabarito": T(sql, tr_sql(sql)), "ordenado": ordenado}
    v = verificar if verificar is not None else auto_verif(sql)
    if v: e["verificar"] = [T(q, tr_sql(q)) for q in v]
    if preparo: e["preparo"] = T(preparo, tr_sql(preparo))
    if exige: e["exige"] = exige
    EX.append(e)

def tinfo(t):
    return ("SELECT name, CASE WHEN upper(type) LIKE '%INT%' THEN 'INT' WHEN upper(type) LIKE '%CHAR%' OR upper(type) LIKE '%TEXT%' THEN 'TXT' "
            "WHEN upper(type) LIKE '%REAL%' OR upper(type) LIKE '%DOUB%' OR upper(type) LIKE '%DEC%' OR upper(type) LIKE '%NUM%' THEN 'NUM' ELSE upper(type) END AS tipo, pk, "
            f"\"notnull\" FROM pragma_table_info('{t}') ORDER BY cid")
def auto_verif(sql):
    """Para comandos que mudam o banco, gera as consultas que conferem o estado final."""
    s = sql.strip()
    m = re.search(r'\bCREATE\s+(?:UNIQUE\s+)?INDEX\s+\w+\s+ON\s+(\w+)\s*\(\s*(\w+)', s, re.I)
    if m: return [f"SELECT COUNT(*) FROM pragma_index_list('{m.group(1)}') AS il JOIN pragma_index_info(il.name) AS ii WHERE ii.name = '{m.group(2)}'"]
    m = re.search(r'\bCREATE\s+VIEW\s+(\w+)', s, re.I)
    if m: return [f"SELECT type FROM sqlite_master WHERE name = '{m.group(1)}'", f"SELECT * FROM {m.group(1)} ORDER BY 1, 2"]
    m = re.search(r'\bDROP\s+TABLE\s+(\w+)', s, re.I)
    if m: return [f"SELECT COUNT(*) FROM sqlite_master WHERE name = '{m.group(1)}'"]
    m = re.search(r'\b(?:CREATE\s+TABLE|ALTER\s+TABLE)\s+(\w+)', s, re.I)
    if m:
        v = [tinfo(m.group(1))]
        if re.search(r'REFERENCES', s, re.I): v.append(f"SELECT \"table\", \"from\", \"to\" FROM pragma_foreign_key_list('{m.group(1)}')")
        if re.search(r'\bINSERT\b', s, re.I): v.append(f"SELECT * FROM {m.group(1)} ORDER BY 1")
        return v
    tabs = []
    for m in re.finditer(r'\b(?:INSERT\s+INTO|UPDATE|DELETE\s+FROM)\s+(\w+)', s, re.I):
        if m.group(1) not in tabs: tabs.append(m.group(1))
    return [f"SELECT * FROM {t} ORDER BY 1" for t in tabs]

# ───────────────────────── Exercícios ─────────────────────────
# Níveis: b = básico, i = intermediário, a = avançado, p = profissional
tema('select', '▤', 'SELECT e colunas', 'SELECT and columns', 'Ler tabelas e escolher colunas, com cálculos simples.', 'Read tables and pick columns, with simple math.', ['SELECT', 'FROM', '*', 'colunas'],
     'SELECT escolhe as colunas, FROM diz a tabela.', 'SELECT picks the columns, FROM names the table.')
X('b', 'Liste **todas as colunas** e linhas da tabela `clientes`.', 'List **all columns** and rows of the `customers` table.', "SELECT * FROM clientes")
X('b', 'Mostre só o `nome` e a `cidade` de cada cliente.', 'Show only each customer\'s `name` and `city`.', "SELECT nome, cidade FROM clientes")
X('b', 'Mostre o `nome` e o `preco` de todos os produtos.', 'Show the `name` and `price` of every product.', "SELECT nome, preco FROM produtos")
X('b', 'Mostre todas as colunas da tabela `fornecedores`.', 'Show every column of the `suppliers` table.', "SELECT * FROM fornecedores")
X('i', 'Mostre `nome`, `categoria` e `estoque` dos produtos, **nessa ordem**.', 'Show the products\' `name`, `category` and `stock`, **in that order**.', "SELECT nome, categoria, estoque FROM produtos")
X('i', 'Liste `id`, `data_pedido` e `status` de todos os pedidos.', 'List `id`, `order_date` and `status` of every order.', "SELECT id, data_pedido, status FROM pedidos")
X('i', 'Mostre o `nome` de cada produto e o **valor parado em estoque** (`preco * estoque`).', 'Show each product `name` and the **value sitting in stock** (`price * stock`).', "SELECT nome, preco * estoque FROM produtos")
X('i', 'Mostre `nome`, `salario` e o **salário anual** (`salario * 12`) de cada funcionário.', 'Show each employee\'s `name`, `salary` and **annual salary** (`salary * 12`).', "SELECT nome, salario, salario * 12 FROM funcionarios")
X('a', 'Mostre o `nome` do cliente e o local no formato `Cidade - UF` (use `||`).', 'Show the customer `name` and the place as `City - ST` (use `||`).', "SELECT nome, cidade || ' - ' || estado FROM clientes")
X('a', 'Mostre `nome` e o preço com **10% de desconto**, arredondado para 2 casas (`ROUND`).', 'Show `name` and the price with a **10% discount**, rounded to 2 decimals (`ROUND`).', "SELECT nome, ROUND(preco * 0.9, 2) FROM produtos")
X('a', 'Para cada item de pedido, mostre `id`, `pedido_id` e o **subtotal** (`quantidade * preco_unit`).', 'For each order item, show `id`, `order_id` and the **subtotal** (`quantity * unit_price`).', "SELECT id, pedido_id, quantidade * preco_unit FROM itens_pedido")
X('p', 'Mostre o `nome` do cliente em **maiúsculas** e o **tamanho** do nome (`UPPER`, `LENGTH`).', 'Show the customer `name` in **uppercase** and the **length** of the name (`UPPER`, `LENGTH`).', "SELECT UPPER(nome), LENGTH(nome) FROM clientes")
X('p', 'Mostre `nome`, `preco`, o preço com 8% de imposto e o **valor do imposto**, ambos arredondados para 2 casas.', 'Show `name`, `price`, the price with 8% tax and the **tax amount**, both rounded to 2 decimals.', "SELECT nome, preco, ROUND(preco * 1.08, 2), ROUND(preco * 0.08, 2) FROM produtos")
X('p', 'Mostre `nome` e a **comissão em reais** de cada funcionário (`salario * comissao`). Quem não tem comissão fica com NULL.', 'Show each employee\'s `name` and **commission amount** (`salary * commission`). Those without commission get NULL.', "SELECT nome, salario * comissao FROM funcionarios")

tema('where', '⚲', 'WHERE e comparadores', 'WHERE and comparisons', 'Filtrar linhas com =, <>, <, >, <=, >=.', 'Filter rows with =, <>, <, >, <=, >=.', ['WHERE', '=', '>', '<', '!='],
     'Texto entre aspas simples, número sem aspas.', 'Text in single quotes, numbers without.')
X('b', 'Liste `nome` e `preco` dos produtos da categoria `Livros`.', 'List `name` and `price` of products in category `Books`.', "SELECT nome, preco FROM produtos WHERE categoria = 'Livros'")
X('b', 'Liste o `nome` dos clientes da cidade `Sao Paulo`.', 'List the `name` of customers from the city `Sao Paulo`.', "SELECT nome FROM clientes WHERE cidade = 'Sao Paulo'")
X('b', 'Liste `nome` e `preco` dos produtos com preço **maior que 1000**.', 'List `name` and `price` of products priced **above 1000**.', "SELECT nome, preco FROM produtos WHERE preco > 1000")
X('b', 'Liste `id` e `cliente_id` dos pedidos com status `cancelado`.', 'List `id` and `customer_id` of orders with status `cancelled`.', "SELECT id, cliente_id FROM pedidos WHERE status = 'cancelado'")
X('i', 'Liste o `nome` dos produtos com estoque **igual a zero**.', 'List the `name` of products with stock **equal to zero**.', "SELECT nome FROM produtos WHERE estoque = 0")
X('i', 'Liste `nome` e `salario` dos funcionários que ganham **até 5000** (inclusive).', 'List `name` and `salary` of employees earning **up to 5000** (inclusive).', "SELECT nome, salario FROM funcionarios WHERE salario <= 5000")
X('i', 'Liste `nome` e `categoria` dos produtos que **não são** da categoria `Eletronicos`.', 'List `name` and `category` of products that are **not** in `Electronics`.', "SELECT nome, categoria FROM produtos WHERE categoria <> 'Eletronicos'")
X('i', 'Liste `id` e `data_pedido` dos pedidos feitos **a partir de** `2024-07-01`.', 'List `id` and `order_date` of orders placed **on or after** `2024-07-01`.', "SELECT id, data_pedido FROM pedidos WHERE data_pedido >= '2024-07-01'")
X('a', 'Liste `nome` e `data_cadastro` dos clientes cadastrados **antes de 2024**.', 'List `name` and `signup_date` of customers who signed up **before 2024**.', "SELECT nome, data_cadastro FROM clientes WHERE data_cadastro < '2024-01-01'")
X('a', 'Liste `id`, `pedido_id` e `quantidade` dos itens com quantidade **3 ou mais**.', 'List `id`, `order_id` and `quantity` of items with quantity **3 or more**.', "SELECT id, pedido_id, quantidade FROM itens_pedido WHERE quantidade >= 3")
X('a', 'Liste o `nome` dos produtos cujo valor em estoque (`preco * estoque`) passa de **10000**.', 'List the `name` of products whose stock value (`price * stock`) exceeds **10000**.', "SELECT nome FROM produtos WHERE preco * estoque > 10000")
X('p', 'Liste `nome` e `cargo` dos funcionários com salário anual (`salario * 12`) acima de **100000**.', 'List `name` and `role` of employees with an annual salary (`salary * 12`) above **100000**.', "SELECT nome, cargo FROM funcionarios WHERE salario * 12 > 100000")
X('p', 'Liste `id` e `frete` dos pedidos com **frete grátis** (frete igual a 0).', 'List `id` and `shipping` of orders with **free shipping** (shipping equal to 0).', "SELECT id, frete FROM pedidos WHERE frete = 0")
X('p', 'Liste o `nome` dos clientes cujo `estado` vem **depois de "PE"** em ordem alfabética.', 'List the `name` of customers whose `state` comes **after "PE"** alphabetically.', "SELECT nome FROM clientes WHERE estado > 'PE'")

tema('logica', '∧', 'AND, OR, NOT', 'AND, OR, NOT', 'Combinar condições e usar parênteses.', 'Combine conditions and use parentheses.', ['AND', 'OR', '( )'],
     'AND = as duas; OR = qualquer uma. AND vem antes do OR: use parênteses!', 'AND = both; OR = either. AND binds before OR: use parentheses!')
X('b', 'Liste `nome` e `preco` dos produtos de `Livros` com preço **abaixo de 100**.', 'List `name` and `price` of `Books` products priced **below 100**.', "SELECT nome, preco FROM produtos WHERE categoria = 'Livros' AND preco < 100")
X('b', 'Liste o `nome` dos clientes de `SP` **ou** `RJ` (coluna `estado`).', 'List the `name` of customers from `SP` **or** `RJ` (column `state`).', "SELECT nome FROM clientes WHERE estado = 'SP' OR estado = 'RJ'")
X('b', 'Liste o `nome` dos clientes VIP (`vip = 1`) de `Curitiba`.', 'List the `name` of VIP customers (`vip = 1`) from `Curitiba`.', "SELECT nome FROM clientes WHERE vip = 1 AND cidade = 'Curitiba'")
X('i', 'Liste `nome` e `departamento` dos funcionários que **não** são do departamento `TI` (use `NOT`).', 'List `name` and `department` of employees **not** in `IT` (use `NOT`).', "SELECT nome, departamento FROM funcionarios WHERE NOT departamento = 'TI'")
X('i', 'Liste `id` e `status` dos pedidos `pendente` **ou** `enviado`.', 'List `id` and `status` of orders that are `pending` **or** `shipped`.', "SELECT id, status FROM pedidos WHERE status = 'pendente' OR status = 'enviado'")
X('i', 'Liste `nome`, `categoria` e `estoque` dos produtos de `Eletronicos` ou `Jogos` com estoque **maior que 10**.', 'List `name`, `category` and `stock` of `Electronics` or `Games` products with stock **above 10**.', "SELECT nome, categoria, estoque FROM produtos WHERE (categoria = 'Eletronicos' OR categoria = 'Jogos') AND estoque > 10")
X('a', 'Liste o `nome` dos funcionários que são `Gerente` **ou** ganham mais de **8000**, mas que **não** são do departamento `Financeiro`.', 'List the `name` of employees who are `Manager` **or** earn more than **8000**, but are **not** in `Finance`.', "SELECT nome FROM funcionarios WHERE (cargo = 'Gerente' OR salario > 8000) AND departamento <> 'Financeiro'")
X('a', 'Liste `id`, `status` e `cupom` dos pedidos `entregue` que usaram o cupom `PROMO10` **ou** `BLACK20`.', 'List `id`, `status` and `coupon` of `delivered` orders that used coupon `PROMO10` **or** `BLACK20`.', "SELECT id, status, cupom FROM pedidos WHERE status = 'entregue' AND (cupom = 'PROMO10' OR cupom = 'BLACK20')")
X('a', 'Liste `nome` e `preco` dos produtos que custam **menos de 60** ou **mais de 1500**.', 'List `name` and `price` of products costing **under 60** or **over 1500**.', "SELECT nome, preco FROM produtos WHERE preco < 60 OR preco > 1500")
X('p', 'Liste o `nome` dos clientes VIP de `SP`, **mais** todos os clientes (VIP ou não) de `RS`.', 'List the `name` of VIP customers from `SP`, **plus** every customer (VIP or not) from `RS`.', "SELECT nome FROM clientes WHERE (vip = 1 AND estado = 'SP') OR estado = 'RS'")
X('p', 'Liste `nome` e `estoque` dos produtos que **não** estão esgotados **e não** são das categorias `Moda` nem `Casa`.', 'List `name` and `stock` of products that are **not** sold out **and not** in `Fashion` or `Home`.', "SELECT nome, estoque FROM produtos WHERE estoque > 0 AND NOT (categoria = 'Moda' OR categoria = 'Casa')")
X('p', 'Liste `id`, `data_pedido` e `frete` dos pedidos do **primeiro semestre de 2024** com frete **maior que 15**.', 'List `id`, `order_date` and `shipping` of orders in the **first half of 2024** with shipping **above 15**.', "SELECT id, data_pedido, frete FROM pedidos WHERE data_pedido >= '2024-01-01' AND data_pedido < '2024-07-01' AND frete > 15")

tema('in_between', '∈', 'IN e BETWEEN', 'IN and BETWEEN', 'Testar listas de valores e intervalos.', 'Test value lists and ranges.', ['IN'],
     "IN ('a','b') = vários OR. BETWEEN x AND y inclui as pontas.", "IN ('a','b') = many ORs. BETWEEN x AND y includes both ends.")
X('b', 'Liste o `nome` dos clientes dos estados `SP`, `RJ` ou `MG` (use `IN`).', 'List the `name` of customers in states `SP`, `RJ` or `MG` (use `IN`).', "SELECT nome FROM clientes WHERE estado IN ('SP', 'RJ', 'MG')")
X('b', 'Liste `nome` e `preco` dos produtos com preço **entre 100 e 300** (use `BETWEEN`).', 'List `name` and `price` of products priced **between 100 and 300** (use `BETWEEN`).', "SELECT nome, preco FROM produtos WHERE preco BETWEEN 100 AND 300")
X('b', 'Liste `id` e `status` dos pedidos com status `pendente` ou `cancelado` (use `IN`).', 'List `id` and `status` of orders with status `pending` or `cancelled` (use `IN`).', "SELECT id, status FROM pedidos WHERE status IN ('pendente', 'cancelado')")
X('i', 'Liste `id` e `data_pedido` dos pedidos feitos **em março de 2024** (use `BETWEEN`).', 'List `id` and `order_date` of orders placed **in March 2024** (use `BETWEEN`).', "SELECT id, data_pedido FROM pedidos WHERE data_pedido BETWEEN '2024-03-01' AND '2024-03-31'")
X('i', 'Liste `nome` e `cargo` dos funcionários que **não** são `Gerente` nem `Diretor` (use `NOT IN`).', 'List `name` and `role` of employees who are **neither** `Manager` nor `Director` (use `NOT IN`).', "SELECT nome, cargo FROM funcionarios WHERE cargo NOT IN ('Gerente', 'Diretor')")
X('i', 'Liste `nome` e `salario` dos funcionários com salário **fora** da faixa de 5000 a 13000 (use `NOT BETWEEN`).', 'List `name` and `salary` of employees whose salary is **outside** 5000 to 13000 (use `NOT BETWEEN`).', "SELECT nome, salario FROM funcionarios WHERE salario NOT BETWEEN 5000 AND 13000")
X('a', 'Liste `id`, `pedido_id` e `produto_id` dos itens dos produtos de id **4, 7 ou 10**.', 'List `id`, `order_id` and `product_id` of items for product ids **4, 7 or 10**.', "SELECT id, pedido_id, produto_id FROM itens_pedido WHERE produto_id IN (4, 7, 10)")
X('a', 'Liste `nome` e `categoria` dos produtos de `Livros` ou `Jogos` com preço entre **50 e 250**.', 'List `name` and `category` of `Books` or `Games` products priced between **50 and 250**.', "SELECT nome, categoria FROM produtos WHERE categoria IN ('Livros', 'Jogos') AND preco BETWEEN 50 AND 250")
X('a', 'Liste `nome` e `data_cadastro` dos clientes cadastrados no **segundo semestre de 2023**.', 'List `name` and `signup_date` of customers who signed up in the **second half of 2023**.', "SELECT nome, data_cadastro FROM clientes WHERE data_cadastro BETWEEN '2023-07-01' AND '2023-12-31'")
X('p', 'Liste o `nome` dos clientes que fizeram algum pedido com cupom (use `IN` com uma lista vinda de `pedidos`).', 'List the `name` of customers who placed an order with a coupon (use `IN` with a list from `orders`).', "SELECT nome FROM clientes WHERE id IN (SELECT cliente_id FROM pedidos WHERE cupom IS NOT NULL)")
X('p', 'Liste `id` e `nota` das avaliações com nota **entre 2 e 4** feitas sobre os produtos **1, 5 ou 8**.', 'List `id` and `rating` of reviews with rating **between 2 and 4** about products **1, 5 or 8**.', "SELECT id, nota FROM avaliacoes WHERE nota BETWEEN 2 AND 4 AND produto_id IN (1, 5, 8)")
X('p', 'Liste `nome` e `estado` dos clientes que **não** são do Sudeste (`SP`, `RJ`, `MG`, `ES`) e se cadastraram em **2024**.', 'List `name` and `state` of customers **not** from the Southeast (`SP`, `RJ`, `MG`, `ES`) who signed up in **2024**.', "SELECT nome, estado FROM clientes WHERE estado NOT IN ('SP', 'RJ', 'MG', 'ES') AND data_cadastro BETWEEN '2024-01-01' AND '2024-12-31'")

tema('like', '≈', 'LIKE', 'LIKE', 'Buscar padrões em texto com % e _.', 'Search text patterns with % and _.', ['LIKE', '%'],
     '% = qualquer coisa (até nada). _ = exatamente um caractere.', '% = anything (even nothing). _ = exactly one character.')
X('b', 'Liste o `nome` dos clientes cujo nome **começa com "J"**.', 'List the `name` of customers whose name **starts with "J"**.', "SELECT nome FROM clientes WHERE nome LIKE 'J%'")
X('b', 'Liste `nome` e `cidade` dos clientes cuja cidade **começa com "Sao"**.', 'List `name` and `city` of customers whose city **starts with "Sao"**.', "SELECT nome, cidade FROM clientes WHERE cidade LIKE 'Sao%'")
X('b', 'Liste o `nome` dos clientes cujo nome **termina com "a"** (o primeiro nome pode ser qualquer um).', 'List the `name` of customers whose name **ends with "a"**.', "SELECT nome FROM clientes WHERE nome LIKE '%a'")
X('i', 'Liste o `nome` dos clientes que têm **"ar"** em qualquer parte do nome.', 'List the `name` of customers with **"ar"** anywhere in the name.', "SELECT nome FROM clientes WHERE nome LIKE '%ar%'")
X('i', 'Liste `nome` e `email` dos clientes cujo e-mail **termina com "@mail.com"**.', 'List `name` and `email` of customers whose email **ends with "@mail.com"**.', "SELECT nome, email FROM clientes WHERE email LIKE '%@mail.com'")
X('i', 'Liste o `nome` dos fornecedores cujo nome **contém "a"** e **termina com "e"** (padrão `%a%e`).', 'List the `name` of suppliers whose name **contains "a"** and **ends with "e"** (pattern `%a%e`).', "SELECT nome FROM fornecedores WHERE nome LIKE '%a%e'")
X('a', 'Liste o `nome` dos clientes cuja **segunda letra** é "a" (use `_`).', 'List the `name` of customers whose **second letter** is "a" (use `_`).', "SELECT nome FROM clientes WHERE nome LIKE '_a%'")
X('a', 'Liste `nome` e `estado` dos clientes cuja UF **termina com "R"** (`PR`, `RR`...) usando `_`.', 'List `name` and `state` of customers whose state code **ends with "R"** using `_`.', "SELECT nome, estado FROM clientes WHERE estado LIKE '_R'")
X('a', 'Liste o `nome` dos clientes cujo nome **não** contém a letra "o" (use `NOT LIKE`).', 'List the `name` of customers whose name does **not** contain the letter "o" (use `NOT LIKE`).', "SELECT nome FROM clientes WHERE nome NOT LIKE '%o%'")
X('p', 'Liste o `nome` dos funcionários cujo **sobrenome** começa com "S" (o nome tem um espaço antes do sobrenome).', 'List the `name` of employees whose **last name** starts with "S" (there is a space before it).', "SELECT nome FROM funcionarios WHERE nome LIKE '% S%'")
X('p', 'Liste `nome` e `email` dos clientes com e-mail cujo usuário (antes do @) tem **exatamente 4 letras**.', 'List `name` and `email` of customers whose email user (before the @) has **exactly 4 letters**.', "SELECT nome, email FROM clientes WHERE email LIKE '____@%'")
X('p', 'Liste o `nome` dos clientes que começam com vogal **A, E, I, O ou U** (combine vários LIKE).', 'List the `name` of customers starting with a vowel **A, E, I, O or U** (combine several LIKEs).', "SELECT nome FROM clientes WHERE nome LIKE 'A%' OR nome LIKE 'E%' OR nome LIKE 'I%' OR nome LIKE 'O%' OR nome LIKE 'U%'")

tema('null', '∅', 'NULL: IS NULL e IS NOT NULL', 'NULL: IS NULL and IS NOT NULL', 'Lidar com valores ausentes, COALESCE e IFNULL.', 'Handle missing values, COALESCE and IFNULL.', ['IS NULL', 'IS NOT NULL'],
     '= NULL nunca funciona. Use IS NULL / IS NOT NULL.', '= NULL never works. Use IS NULL / IS NOT NULL.')
X('b', 'Liste o `nome` dos clientes **sem e-mail** cadastrado.', 'List the `name` of customers with **no email** on file.', "SELECT nome FROM clientes WHERE email IS NULL")
X('b', 'Liste `nome` e `email` dos clientes que **têm** e-mail.', 'List `name` and `email` of customers who **have** an email.', "SELECT nome, email FROM clientes WHERE email IS NOT NULL")
X('b', 'Liste `id` e `cliente_id` dos pedidos **sem frete** registrado (retirada na loja).', 'List `id` and `customer_id` of orders with **no shipping** recorded (store pickup).', "SELECT id, cliente_id FROM pedidos WHERE frete IS NULL")
X('b', 'Liste `id` e `cupom` dos pedidos que **usaram cupom**.', 'List `id` and `coupon` of orders that **used a coupon**.', "SELECT id, cupom FROM pedidos WHERE cupom IS NOT NULL")
X('i', 'Liste o `nome` dos produtos **sem fornecedor**.', 'List the `name` of products with **no supplier**.', "SELECT nome FROM produtos WHERE fornecedor_id IS NULL")
X('i', 'Liste `nome` e `cargo` dos funcionários que **não têm comissão**.', 'List `name` and `role` of employees with **no commission**.', "SELECT nome, cargo FROM funcionarios WHERE comissao IS NULL")
X('i', 'Liste o `nome` de quem **não tem gerente** na tabela `funcionarios`.', 'List the `name` of whoever has **no manager** in `employees`.', "SELECT nome FROM funcionarios WHERE gerente_id IS NULL")
X('i', 'Liste `id` e `nota` das avaliações **sem comentário**.', 'List `id` and `rating` of reviews **without a comment**.', "SELECT id, nota FROM avaliacoes WHERE comentario IS NULL")
X('a', 'Mostre `nome` e o e-mail de cada cliente, trocando NULL por `sem email` (use `COALESCE`).', 'Show each customer `name` and email, replacing NULL with `no email` (use `COALESCE`).', "SELECT nome, COALESCE(email, 'sem email') FROM clientes")
X('a', 'Mostre `id` e o frete de cada pedido, trocando NULL por **0** (use `IFNULL`).', 'Show `id` and the shipping of each order, replacing NULL with **0** (use `IFNULL`).', "SELECT id, IFNULL(frete, 0) FROM pedidos")
X('a', 'Liste `id`, `status` dos pedidos **sem cupom** e **com frete** maior que 20.', 'List `id`, `status` of orders **without a coupon** and **with shipping** above 20.', "SELECT id, status FROM pedidos WHERE cupom IS NULL AND frete > 20")
X('p', 'Mostre `nome` e o **ganho total** de cada funcionário: salário + salário × comissão, tratando comissão NULL como 0.', 'Show each employee\'s `name` and **total pay**: salary + salary × commission, treating NULL commission as 0.', "SELECT nome, salario + salario * COALESCE(comissao, 0) FROM funcionarios")
X('p', 'Conte quantos pedidos **não têm frete** e quantos **têm**, numa linha só (use `COUNT(*)` e `COUNT(frete)`).', 'Count how many orders have **no shipping** and how many **do**, in one row (use `COUNT(*)` and `COUNT(shipping)`).', "SELECT COUNT(*) - COUNT(frete), COUNT(frete) FROM pedidos")
X('p', 'Mostre `id` e uma coluna que vale o `cupom`, ou `sem cupom` se for NULL, só dos pedidos `entregue`.', 'Show `id` and a column with the `coupon`, or `no coupon` when NULL, only for `delivered` orders.', "SELECT id, COALESCE(cupom, 'sem cupom') FROM pedidos WHERE status = 'entregue'")

tema('orderby', '⇅', 'ORDER BY', 'ORDER BY', 'Ordenar por uma ou mais colunas, ASC e DESC.', 'Sort by one or more columns, ASC and DESC.', ['ORDER BY', 'DESC'],
     'ASC = crescente (padrão), DESC = decrescente. Dá para ordenar por várias colunas.', 'ASC = ascending (default), DESC = descending. You can sort by several columns.')
X('b', 'Liste `nome` e `preco` dos produtos do **mais barato ao mais caro**.', 'List `name` and `price` of products from **cheapest to most expensive**.', "SELECT nome, preco FROM produtos ORDER BY preco", True)
X('b', 'Liste o `nome` dos clientes em **ordem alfabética**.', 'List the `name` of customers in **alphabetical order**.', "SELECT nome FROM clientes ORDER BY nome", True)
X('b', 'Liste `nome` e `salario` dos funcionários do **maior para o menor** salário.', 'List `name` and `salary` of employees from **highest to lowest** salary.', "SELECT nome, salario FROM funcionarios ORDER BY salario DESC", True)
X('i', 'Liste `nome`, `categoria` e `preco` ordenando por **categoria** (A→Z) e, dentro dela, pelo **preço do maior ao menor**.', 'List `name`, `category` and `price` sorted by **category** (A→Z) and, within it, by **price high to low**.', "SELECT nome, categoria, preco FROM produtos ORDER BY categoria, preco DESC", True)
X('i', 'Liste `id` e `data_pedido` dos pedidos do **mais recente para o mais antigo**.', 'List `id` and `order_date` of orders from **newest to oldest**.', "SELECT id, data_pedido FROM pedidos ORDER BY data_pedido DESC", True)
X('i', 'Liste `nome`, `estado` e `cidade` dos clientes ordenados por estado, depois cidade, depois nome.', 'List `name`, `state` and `city` of customers sorted by state, then city, then name.', "SELECT nome, estado, cidade FROM clientes ORDER BY estado, cidade, nome", True)
X('a', 'Liste `nome` e o valor em estoque (`preco * estoque`) do **maior para o menor** valor.', 'List `name` and stock value (`price * stock`) from **highest to lowest** value.', "SELECT nome, preco * estoque FROM produtos ORDER BY preco * estoque DESC", True)
X('a', 'Liste `nome` e `departamento` dos funcionários ordenados por departamento e, dentro dele, pela **data de admissão mais antiga**.', 'List `name` and `department` of employees sorted by department and, within it, by **earliest hire date**.', "SELECT nome, departamento FROM funcionarios ORDER BY departamento, data_admissao", True)
X('a', 'Liste `nome` e `comissao` dos funcionários pela comissão do maior para o menor, com os **NULL no final** (`NULLS LAST`).', 'List `name` and `commission` of employees by commission high to low, with **NULLs last** (`NULLS LAST`).', "SELECT nome, comissao FROM funcionarios ORDER BY comissao DESC NULLS LAST, nome", True)
X('p', 'Liste o `nome` dos clientes ordenados pelo **tamanho do nome** (menor primeiro) e, empatando, em ordem alfabética.', 'List the `name` of customers sorted by **name length** (shortest first) and, on ties, alphabetically.', "SELECT nome FROM clientes ORDER BY LENGTH(nome), nome", True)
X('p', 'Liste `id`, `status` e `data_pedido` ordenando: primeiro os `pendente`, depois o resto; dentro de cada grupo, por data (use `CASE` no ORDER BY).', 'List `id`, `status` and `order_date` sorting `pending` first, then the rest; within each group, by date (use `CASE` in ORDER BY).', "SELECT id, status, data_pedido FROM pedidos ORDER BY CASE WHEN status = 'pendente' THEN 0 ELSE 1 END, data_pedido", True)
X('p', 'Liste `nome` e `preco` dos produtos de `Eletronicos` do mais caro ao mais barato e, em seguida (mesma consulta), os demais pelo nome. Dica: ordene por `categoria = \'Eletronicos\'` DESC.', 'List `name` and `price` with `Electronics` first (priciest first), then everything else by name. Tip: sort by `category = \'Electronics\'` DESC.', "SELECT nome, preco FROM produtos ORDER BY categoria = 'Eletronicos' DESC, CASE WHEN categoria = 'Eletronicos' THEN -preco END, nome", True)

tema('limit', '✂', 'LIMIT e OFFSET', 'LIMIT and OFFSET', 'Top N, paginação e o segundo maior.', 'Top N, pagination and the second highest.', ['LIMIT'],
     'Ordene antes de cortar! OFFSET pula linhas.', 'Sort before you cut! OFFSET skips rows.')
X('b', 'Mostre `nome` e `preco` dos **3 produtos mais caros**.', 'Show `name` and `price` of the **3 most expensive products**.', "SELECT nome, preco FROM produtos ORDER BY preco DESC LIMIT 3", True)
X('b', 'Mostre o `nome` dos **5 primeiros** clientes em ordem alfabética.', 'Show the `name` of the **first 5** customers alphabetically.', "SELECT nome FROM clientes ORDER BY nome LIMIT 5", True)
X('b', 'Mostre `id` e `data_pedido` do **pedido mais antigo**.', 'Show `id` and `order_date` of the **oldest order**.', "SELECT id, data_pedido FROM pedidos ORDER BY data_pedido LIMIT 1", True)
X('i', 'Mostre `nome` e `salario` do **funcionário mais bem pago**.', 'Show `name` and `salary` of the **best-paid employee**.', "SELECT nome, salario FROM funcionarios ORDER BY salario DESC LIMIT 1", True)
X('i', 'Mostre `nome` e `estoque` dos **4 produtos com menos estoque**, empatando por nome.', 'Show `name` and `stock` of the **4 products with the lowest stock**, ties by name.', "SELECT nome, estoque FROM produtos ORDER BY estoque, nome LIMIT 4", True)
X('i', 'Paginação: mostre a **2ª página** de clientes (5 por página) em ordem de `id`.', 'Pagination: show the **2nd page** of customers (5 per page) in `id` order.', "SELECT id, nome FROM clientes ORDER BY id LIMIT 5 OFFSET 5", True)
X('a', 'Mostre `nome` e `preco` do **segundo produto mais caro** (use OFFSET).', 'Show `name` and `price` of the **second most expensive product** (use OFFSET).', "SELECT nome, preco FROM produtos ORDER BY preco DESC LIMIT 1 OFFSET 1", True)
X('a', 'Mostre `id`, `data_pedido` dos **3 pedidos entregues mais recentes**.', 'Show `id`, `order_date` of the **3 most recent delivered orders**.', "SELECT id, data_pedido FROM pedidos WHERE status = 'entregue' ORDER BY data_pedido DESC LIMIT 3", True)
X('a', 'Mostre a **4ª página** de produtos (4 por página) ordenados por preço crescente: `nome`, `preco`.', 'Show the **4th page** of products (4 per page) sorted by price ascending: `name`, `price`.', "SELECT nome, preco FROM produtos ORDER BY preco LIMIT 4 OFFSET 12", True)
X('p', 'Mostre os **2 funcionários de TI** mais bem pagos, **sem contar** o gerente (cargo `Gerente`).', 'Show the **2 best-paid IT employees**, **excluding** the manager (role `Manager`).', "SELECT nome, salario FROM funcionarios WHERE departamento = 'TI' AND cargo <> 'Gerente' ORDER BY salario DESC LIMIT 2", True)
X('p', 'Mostre `produto_id` e `quantidade` dos **3 itens com maior quantidade**; em empate, o de maior `preco_unit` primeiro.', 'Show `product_id` and `quantity` of the **3 items with the largest quantity**; on ties, highest `unit_price` first.', "SELECT produto_id, quantidade FROM itens_pedido ORDER BY quantidade DESC, preco_unit DESC LIMIT 3", True)
X('p', 'Mostre o `nome` do **último cliente cadastrado em 2023**.', 'Show the `name` of the **last customer who signed up in 2023**.', "SELECT nome FROM clientes WHERE data_cadastro < '2024-01-01' ORDER BY data_cadastro DESC LIMIT 1", True)

tema('distinct', '◇', 'DISTINCT', 'DISTINCT', 'Remover repetições, inclusive em várias colunas.', 'Remove repeats, including across several columns.', ['DISTINCT'],
     'DISTINCT olha a linha inteira do resultado.', 'DISTINCT looks at the whole result row.')
X('b', 'Liste cada `categoria` de produto **uma vez só**.', 'List each product `category` **only once**.', "SELECT DISTINCT categoria FROM produtos")
X('b', 'Liste cada `cidade` de cliente sem repetir.', 'List each customer `city` without repeats.', "SELECT DISTINCT cidade FROM clientes")
X('b', 'Liste cada `status` de pedido sem repetir.', 'List each order `status` without repeats.', "SELECT DISTINCT status FROM pedidos")
X('i', 'Liste as combinações **distintas** de `cargo` e `departamento`.', 'List the **distinct** combinations of `role` and `department`.', "SELECT DISTINCT cargo, departamento FROM funcionarios")
X('i', 'Liste os `cliente_id` distintos que fizeram pedidos, em ordem crescente.', 'List the distinct `customer_id`s that placed orders, ascending.', "SELECT DISTINCT cliente_id FROM pedidos ORDER BY cliente_id", True)
X('i', 'Liste os `pais` distintos dos fornecedores em ordem alfabética.', 'List the distinct supplier `country` values alphabetically.', "SELECT DISTINCT pais FROM fornecedores ORDER BY pais", True)
X('a', 'Conte **quantas cidades diferentes** têm clientes (use `COUNT(DISTINCT ...)`).', 'Count **how many different cities** have customers (use `COUNT(DISTINCT ...)`).', "SELECT COUNT(DISTINCT cidade) FROM clientes")
X('a', 'Liste os `produto_id` distintos que **já foram vendidos**, em ordem.', 'List the distinct `product_id`s that **have been sold**, in order.', "SELECT DISTINCT produto_id FROM itens_pedido ORDER BY produto_id", True)
X('a', 'Conte quantos **cupons diferentes** já foram usados.', 'Count how many **different coupons** have been used.', "SELECT COUNT(DISTINCT cupom) FROM pedidos")
X('p', 'Conte quantos **clientes diferentes** fizeram pedidos em **2024-12**.', 'Count how many **different customers** ordered in **2024-12**.', "SELECT COUNT(DISTINCT cliente_id) FROM pedidos WHERE data_pedido LIKE '2024-12%'")
X('p', 'Liste os **anos de cadastro** distintos dos clientes (use `strftime(\'%Y\', data_cadastro)`).', 'List the distinct customer **signup years** (use `strftime(\'%Y\', signup_date)`).', "SELECT DISTINCT strftime('%Y', data_cadastro) FROM clientes")
X('p', 'Liste os pares distintos (`estado`, `vip`) dos clientes, ordenados por estado e vip.', 'List the distinct (`state`, `vip`) pairs of customers, sorted by state and vip.', "SELECT DISTINCT estado, vip FROM clientes ORDER BY estado, vip", True)

tema('agregacao', 'Σ', 'COUNT, SUM, AVG, MIN, MAX', 'COUNT, SUM, AVG, MIN, MAX', 'Resumir muitas linhas em um número.', 'Summarize many rows into one number.', ['COUNT', 'SUM', 'AVG', 'MIN', 'MAX'],
     'Agregações transformam muitas linhas em uma. COUNT(coluna) ignora NULL.', 'Aggregates turn many rows into one. COUNT(column) skips NULL.')
X('b', 'Quantos clientes existem? (uma linha, um número)', 'How many customers are there? (one row, one number)', "SELECT COUNT(*) FROM clientes")
X('b', 'Qual o **preço médio** dos produtos?', 'What is the **average price** of the products?', "SELECT AVG(preco) FROM produtos")
X('b', 'Qual o **maior** e o **menor** salário? (duas colunas)', 'What are the **highest** and **lowest** salaries? (two columns)', "SELECT MAX(salario), MIN(salario) FROM funcionarios")
X('b', 'Qual a **soma do estoque** de todos os produtos?', 'What is the **total stock** of all products?', "SELECT SUM(estoque) FROM produtos")
X('i', 'Quantos clientes **têm e-mail**? (use `COUNT(email)`)', 'How many customers **have an email**? (use `COUNT(email)`)', "SELECT COUNT(email) FROM clientes")
X('i', 'Qual o **faturamento total** dos itens vendidos (`quantidade * preco_unit`)?', 'What is the **total revenue** of sold items (`quantity * unit_price`)?', "SELECT SUM(quantidade * preco_unit) FROM itens_pedido")
X('i', 'Qual a **nota média** das avaliações, arredondada para 2 casas?', 'What is the **average rating** of the reviews, rounded to 2 decimals?', "SELECT ROUND(AVG(nota), 2) FROM avaliacoes")
X('i', 'Quantos pedidos foram **cancelados**?', 'How many orders were **cancelled**?', "SELECT COUNT(*) FROM pedidos WHERE status = 'cancelado'")
X('a', 'Qual a data do **primeiro** e do **último** pedido?', 'What are the dates of the **first** and **last** orders?', "SELECT MIN(data_pedido), MAX(data_pedido) FROM pedidos")
X('a', 'Qual o **frete médio** só dos pedidos que **pagaram frete** (frete > 0)? Arredonde para 2 casas.', 'What is the **average shipping** only for orders that **paid shipping** (shipping > 0)? Round to 2 decimals.', "SELECT ROUND(AVG(frete), 2) FROM pedidos WHERE frete > 0")
X('a', 'Quantos produtos estão **esgotados** e qual o **preço médio** deles?', 'How many products are **sold out** and what is their **average price**?', "SELECT COUNT(*), AVG(preco) FROM produtos WHERE estoque = 0")
X('p', 'Numa linha: total de pedidos, pedidos com cupom e o **percentual com cupom** (arredondado a 1 casa).', 'In one row: total orders, orders with a coupon and the **percentage with a coupon** (rounded to 1 decimal).', "SELECT COUNT(*), COUNT(cupom), ROUND(100.0 * COUNT(cupom) / COUNT(*), 1) FROM pedidos")
X('p', 'Qual a **diferença** entre o maior e o menor preço de produto?', 'What is the **difference** between the highest and lowest product price?', "SELECT MAX(preco) - MIN(preco) FROM produtos")
X('p', 'Qual o **gasto com comissões** por mês (`SUM(salario * comissao)`), arredondado a 2 casas?', 'What is the monthly **commission spend** (`SUM(salary * commission)`), rounded to 2 decimals?', "SELECT ROUND(SUM(salario * comissao), 2) FROM funcionarios")

tema('groupby', '⊞', 'GROUP BY', 'GROUP BY', 'Agregar por grupo.', 'Aggregate per group.', ['GROUP BY'],
     'Coluna no SELECT sem agregação → vai no GROUP BY.', 'Non-aggregated SELECT column → goes in GROUP BY.')
X('b', 'Quantos produtos há em **cada categoria**?', 'How many products are in **each category**?', "SELECT categoria, COUNT(*) FROM produtos GROUP BY categoria")
X('b', 'Quantos clientes há em **cada estado**?', 'How many customers are in **each state**?', "SELECT estado, COUNT(*) FROM clientes GROUP BY estado")
X('b', 'Quantos pedidos há em **cada status**?', 'How many orders are in **each status**?', "SELECT status, COUNT(*) FROM pedidos GROUP BY status")
X('i', 'Qual o **salário médio** de cada departamento? Arredonde para 2 casas.', 'What is the **average salary** of each department? Round to 2 decimals.', "SELECT departamento, ROUND(AVG(salario), 2) FROM funcionarios GROUP BY departamento")
X('i', 'Qual o **preço mais caro** de cada categoria?', 'What is the **highest price** in each category?', "SELECT categoria, MAX(preco) FROM produtos GROUP BY categoria")
X('i', 'Quantos pedidos **cada cliente** fez? (`cliente_id`, quantidade), do que mais pediu para o que menos; empate por cliente_id.', 'How many orders did **each customer** place? (`customer_id`, count), most first; ties by customer_id.', "SELECT cliente_id, COUNT(*) FROM pedidos GROUP BY cliente_id ORDER BY COUNT(*) DESC, cliente_id", True)
X('a', 'Qual o **faturamento** de cada pedido (soma de quantidade × preco_unit)? (`pedido_id`, faturamento)', 'What is the **revenue** of each order (sum of quantity × unit_price)? (`order_id`, revenue)', "SELECT pedido_id, SUM(quantidade * preco_unit) FROM itens_pedido GROUP BY pedido_id")
X('a', 'Quantos pedidos houve em **cada mês** de 2024? (use `strftime(\'%m\', data_pedido)`), em ordem de mês.', 'How many orders were there in **each month** of 2024? (use `strftime(\'%m\', order_date)`), in month order.', "SELECT strftime('%m', data_pedido) AS mes, COUNT(*) FROM pedidos GROUP BY mes ORDER BY mes", True)
X('a', 'Quantos funcionários há por **departamento e cargo**?', 'How many employees are there per **department and role**?', "SELECT departamento, cargo, COUNT(*) FROM funcionarios GROUP BY departamento, cargo")
X('a', 'Qual a **nota média** de cada produto avaliado? (`produto_id`, média arredondada a 1 casa)', 'What is the **average rating** of each reviewed product? (`product_id`, average rounded to 1 decimal)', "SELECT produto_id, ROUND(AVG(nota), 1) FROM avaliacoes GROUP BY produto_id")
X('p', 'Quantas **unidades** de cada produto foram vendidas? Ordene da mais vendida para a menos; empate por produto_id.', 'How many **units** of each product were sold? Sort best-selling first; ties by product_id.', "SELECT produto_id, SUM(quantidade) FROM itens_pedido GROUP BY produto_id ORDER BY SUM(quantidade) DESC, produto_id", True)
X('p', 'Para cada **ano de cadastro**, quantos clientes são VIP e quantos não são? (ano, vips, não vips)', 'For each **signup year**, how many customers are VIP and how many are not? (year, vips, non-vips)', "SELECT strftime('%Y', data_cadastro) AS ano, SUM(vip), COUNT(*) - SUM(vip) FROM clientes GROUP BY ano")
X('p', 'Para cada status, mostre a quantidade de pedidos e o **frete total** (NULL conta como 0).', 'For each status, show the order count and **total shipping** (NULL counts as 0).', "SELECT status, COUNT(*), SUM(COALESCE(frete, 0)) FROM pedidos GROUP BY status")

tema('having', '⊟', 'HAVING', 'HAVING', 'Filtrar grupos depois de agrupar.', 'Filter groups after grouping.', ['HAVING'],
     'WHERE filtra linhas antes; HAVING filtra grupos depois.', 'WHERE filters rows before; HAVING filters groups after.')
X('b', 'Quais categorias têm **mais de 3 produtos**? (categoria, quantidade)', 'Which categories have **more than 3 products**? (category, count)', "SELECT categoria, COUNT(*) FROM produtos GROUP BY categoria HAVING COUNT(*) > 3")
X('b', 'Quais estados têm **pelo menos 3 clientes**?', 'Which states have **at least 3 customers**?', "SELECT estado, COUNT(*) FROM clientes GROUP BY estado HAVING COUNT(*) >= 3")
X('b', 'Quais clientes (`cliente_id`) fizeram **mais de 2 pedidos**?', 'Which customers (`customer_id`) placed **more than 2 orders**?', "SELECT cliente_id, COUNT(*) FROM pedidos GROUP BY cliente_id HAVING COUNT(*) > 2")
X('i', 'Quais departamentos têm **salário médio acima de 8000**?', 'Which departments have an **average salary above 8000**?', "SELECT departamento, AVG(salario) FROM funcionarios GROUP BY departamento HAVING AVG(salario) > 8000")
X('i', 'Quais pedidos (`pedido_id`) faturaram **mais de 1000**?', 'Which orders (`order_id`) brought in **more than 1000**?', "SELECT pedido_id, SUM(quantidade * preco_unit) FROM itens_pedido GROUP BY pedido_id HAVING SUM(quantidade * preco_unit) > 1000")
X('i', 'Quais produtos têm **nota média de pelo menos 4**? (produto_id, média)', 'Which products have an **average rating of at least 4**? (product_id, average)', "SELECT produto_id, AVG(nota) FROM avaliacoes GROUP BY produto_id HAVING AVG(nota) >= 4")
X('a', 'Considerando só pedidos `entregue`, quais clientes têm **2 ou mais** entregas?', 'Considering only `delivered` orders, which customers have **2 or more** deliveries?', "SELECT cliente_id, COUNT(*) FROM pedidos WHERE status = 'entregue' GROUP BY cliente_id HAVING COUNT(*) >= 2")
X('a', 'Quais categorias têm **estoque total abaixo de 50**?', 'Which categories have a **total stock below 50**?', "SELECT categoria, SUM(estoque) FROM produtos GROUP BY categoria HAVING SUM(estoque) < 50")
X('a', 'Quais produtos receberam **mais de uma avaliação** e têm nota média **abaixo de 4**?', 'Which products got **more than one review** and have an average rating **below 4**?', "SELECT produto_id, COUNT(*), AVG(nota) FROM avaliacoes GROUP BY produto_id HAVING COUNT(*) > 1 AND AVG(nota) < 4")
X('p', 'Quais meses de 2024 tiveram **3 ou mais pedidos**? (mês, quantidade) em ordem de mês.', 'Which months of 2024 had **3 or more orders**? (month, count) in month order.', "SELECT strftime('%m', data_pedido) AS mes, COUNT(*) FROM pedidos GROUP BY mes HAVING COUNT(*) >= 3 ORDER BY mes", True)
X('p', 'Quais produtos venderam **5 ou mais unidades**? Ordene do mais vendido; empate por produto_id.', 'Which products sold **5 or more units**? Sort best-selling first; ties by product_id.', "SELECT produto_id, SUM(quantidade) FROM itens_pedido GROUP BY produto_id HAVING SUM(quantidade) >= 5 ORDER BY SUM(quantidade) DESC, produto_id", True)
X('p', 'Quais departamentos têm **diferença** entre o maior e o menor salário **acima de 5000**?', 'Which departments have a **gap** between highest and lowest salary **above 5000**?', "SELECT departamento, MAX(salario) - MIN(salario) FROM funcionarios GROUP BY departamento HAVING MAX(salario) - MIN(salario) > 5000")

tema('alias', '✎', 'AS e expressões', 'AS and expressions', 'Apelidos de coluna e de tabela, contas no SELECT.', 'Column and table aliases, math in SELECT.', ['AS'],
     'AS dá um nome bonito à coluna. Apelidos de tabela encurtam a consulta.', 'AS gives the column a nice name. Table aliases shorten the query.')
X('b', 'Mostre `nome` e o preço com o apelido `preco_final`.', 'Show `name` and the price aliased `final_price`.', "SELECT nome, preco AS preco_final FROM produtos")
X('b', 'Conte os clientes com o apelido `total`.', 'Count the customers, aliased `total`.', "SELECT COUNT(*) AS total FROM clientes")
X('b', 'Mostre `nome` e `salario * 12` com o apelido `salario_anual`.', 'Show `name` and `salary * 12` aliased `annual_salary`.', "SELECT nome, salario * 12 AS salario_anual FROM funcionarios")
X('i', 'Usando o apelido de tabela `p`, mostre `p.nome` e `p.preco` dos produtos de `Moda`.', 'Using the table alias `p`, show `p.name` and `p.price` of `Fashion` products.', "SELECT p.nome, p.preco FROM produtos AS p WHERE p.categoria = 'Moda'")
X('i', 'Mostre `nome` e `preco * estoque` com o apelido `valor_estoque`, ordenado por esse apelido (maior primeiro).', 'Show `name` and `price * stock` aliased `stock_value`, sorted by that alias (highest first).', "SELECT nome, preco * estoque AS valor_estoque FROM produtos ORDER BY valor_estoque DESC", True)
X('i', 'Mostre `id` e o subtotal de cada item com o apelido `subtotal`, só dos itens com subtotal acima de 500.', 'Show `id` and each item\'s subtotal aliased `subtotal`, only items with subtotal above 500.', "SELECT id, quantidade * preco_unit AS subtotal FROM itens_pedido WHERE quantidade * preco_unit > 500")
X('a', 'Mostre `nome` e o preço em **dólar** (divida por 5, 2 casas) com o apelido `preco_final`.', 'Show `name` and the price in **dollars** (divide by 5, 2 decimals) aliased `final_price`.', "SELECT nome, ROUND(preco / 5, 2) AS preco_final FROM produtos")
X('a', 'Mostre `nome` e há quantos **anos** cada funcionário foi admitido até 2025 (2025 − ano de admissão) como `ano`.', 'Show `name` and how many **years** since each employee was hired until 2025 (2025 − hire year) as `year`.', "SELECT nome, 2025 - CAST(strftime('%Y', data_admissao) AS INTEGER) AS ano FROM funcionarios")
X('a', 'Mostre `nome` e a **porcentagem** do estoque de cada produto em relação a 100 unidades, com 1 casa, como `percentual`.', 'Show `name` and each product\'s stock as a **percentage** of 100 units, 1 decimal, as `percentage`.', "SELECT nome, ROUND(estoque * 100.0 / 100, 1) AS percentual FROM produtos")
X('p', 'Mostre `id`, frete e o **valor total estimado** do pedido como frete + 100, tratando NULL como 0, com apelido `subtotal`, do maior para o menor; empate por id.', 'Show `id`, shipping and an **estimated total** as shipping + 100, treating NULL as 0, aliased `subtotal`, highest first; ties by id.', "SELECT id, frete, COALESCE(frete, 0) + 100 AS subtotal FROM pedidos ORDER BY subtotal DESC, id", True)
X('p', 'Mostre `nome` e a **inicial + sobrenome** (ex.: "A. Souza") como `contato`. Use `substr` e `instr`.', 'Show `name` and the **initial + last name** (e.g. "A. Souza") as `contact`. Use `substr` and `instr`.', "SELECT nome, substr(nome, 1, 1) || '. ' || substr(nome, instr(nome, ' ') + 1) AS contato FROM clientes")

tema('case', '⑂', 'CASE WHEN', 'CASE WHEN', 'Criar rótulos e regras de negócio dentro da consulta.', 'Create labels and business rules inside the query.', ['CASE WHEN'],
     'CASE testa os WHEN em ordem; o primeiro verdadeiro vence. ELSE cobre o resto.', 'CASE checks each WHEN in order; the first true one wins. ELSE covers the rest.')
X('b', "Mostre `nome` e uma coluna `faixa`: `'barato'` se preço < 100, senão `'caro'`.", "Show `name` and a column `tier`: `'cheap'` if price < 100, otherwise `'expensive'`.", "SELECT nome, CASE WHEN preco < 100 THEN 'barato' ELSE 'caro' END AS faixa FROM produtos")
X('b', "Mostre `nome` e `situacao`: `'esgotado'` se estoque = 0, senão `'disponivel'`.", "Show `name` and `situation`: `'sold out'` if stock = 0, otherwise `'available'`.", "SELECT nome, CASE WHEN estoque = 0 THEN 'esgotado' ELSE 'disponivel' END AS situacao FROM produtos")
X('b', "Mostre `nome` e `contato`: `'sem email'` quando o e-mail é NULL, senão o próprio e-mail.", "Show `name` and `contact`: `'no email'` when email is NULL, otherwise the email.", "SELECT nome, CASE WHEN email IS NULL THEN 'sem email' ELSE email END AS contato FROM clientes")
X('i', "Mostre `nome` e `faixa`: `'barato'` (< 100), `'medio'` (< 500) ou `'caro'`.", "Show `name` and `tier`: `'cheap'` (< 100), `'mid'` (< 500) or `'expensive'`.", "SELECT nome, CASE WHEN preco < 100 THEN 'barato' WHEN preco < 500 THEN 'medio' ELSE 'caro' END AS faixa FROM produtos")
X('i', "Mostre `id` e `situacao`: `'finalizado'` para entregue ou cancelado, `'em andamento'` para os outros.", "Show `id` and `situation`: `'finished'` for delivered or cancelled, `'in progress'` for the rest.", "SELECT id, CASE WHEN status IN ('entregue', 'cancelado') THEN 'finalizado' ELSE 'em andamento' END AS situacao FROM pedidos")
X('i', "Mostre `id`, `nota` e `nivel`: `'positiva'` (4–5), `'neutra'` (3), `'negativa'` (1–2).", "Show `id`, `rating` and `level`: `'positive'` (4–5), `'neutral'` (3), `'negative'` (1–2).", "SELECT id, nota, CASE WHEN nota >= 4 THEN 'positiva' WHEN nota = 3 THEN 'neutra' ELSE 'negativa' END AS nivel FROM avaliacoes")
X('a', "Conte quantos produtos há em cada `faixa` (`'barato'` < 100, `'medio'` < 500, `'caro'`).", "Count how many products fall in each `tier` (`'cheap'` < 100, `'mid'` < 500, `'expensive'`).", "SELECT CASE WHEN preco < 100 THEN 'barato' WHEN preco < 500 THEN 'medio' ELSE 'caro' END AS faixa, COUNT(*) FROM produtos GROUP BY faixa")
X('a', "Numa linha só, conte pedidos `entregue`, `cancelado` e os demais (use `SUM(CASE ...)`).", "In one row, count `delivered`, `cancelled` and other orders (use `SUM(CASE ...)`).", "SELECT SUM(CASE WHEN status = 'entregue' THEN 1 ELSE 0 END), SUM(CASE WHEN status = 'cancelado' THEN 1 ELSE 0 END), SUM(CASE WHEN status NOT IN ('entregue', 'cancelado') THEN 1 ELSE 0 END) FROM pedidos")
X('a', "Mostre `nome` e o **novo salário**: +10% para `Estagiario`, +5% para `Vendedor`, igual para os outros.", "Show `name` and the **new salary**: +10% for `Intern`, +5% for `Salesperson`, unchanged for others.", "SELECT nome, CASE cargo WHEN 'Estagiario' THEN salario * 1.10 WHEN 'Vendedor' THEN salario * 1.05 ELSE salario END FROM funcionarios")
X('p', "Para cada categoria, mostre quantos produtos estão **esgotados** e quantos **disponíveis** (duas colunas com `SUM(CASE ...)`).", "For each category, show how many products are **sold out** and how many **available** (two `SUM(CASE ...)` columns).", "SELECT categoria, SUM(CASE WHEN estoque = 0 THEN 1 ELSE 0 END), SUM(CASE WHEN estoque > 0 THEN 1 ELSE 0 END) FROM produtos GROUP BY categoria")
X('p', "Mostre `nome` e `situacao`: `'novo'` se cadastrado em 2024, senão `'antigo'`; ordene com os novos primeiro e depois por nome.", "Show `name` and `situation`: `'new'` if signed up in 2024, otherwise `'old'`; sort new first, then by name.", "SELECT nome, CASE WHEN data_cadastro >= '2024-01-01' THEN 'novo' ELSE 'antigo' END AS situacao FROM clientes ORDER BY situacao DESC, nome", True)
X('p', "Mostre `id` e `situacao`: `'retirada'` se o frete for NULL, `'sem frete'` se for 0, senão o valor do frete como texto.", "Show `id` and `situation` = `'pickup'` if shipping is NULL, `'no shipping'` if shipping = 0, otherwise the shipping value.", "SELECT id, CASE WHEN frete IS NULL THEN 'retirada' WHEN frete = 0 THEN 'sem frete' ELSE CAST(frete AS TEXT) END AS situacao FROM pedidos")

tema('funcoes', 'ƒ', 'Funções de texto e data', 'Text and date functions', 'UPPER, LOWER, LENGTH, SUBSTR, REPLACE, ||, strftime, date.', 'UPPER, LOWER, LENGTH, SUBSTR, REPLACE, ||, strftime, date.', ['FUNCOES'],
     "strftime('%Y', data) pega o ano; substr(texto, início, tamanho) recorta.", "strftime('%Y', date) gets the year; substr(text, start, length) slices.")
X('b', 'Mostre o `nome` dos clientes em **minúsculas** (`LOWER`).', 'Show customer `name` in **lowercase** (`LOWER`).', "SELECT LOWER(nome) FROM clientes")
X('b', 'Mostre o **ano** de cada pedido (`strftime(\'%Y\', data_pedido)`) e o `id`.', 'Show the **year** of each order (`strftime(\'%Y\', order_date)`) and its `id`.', "SELECT id, strftime('%Y', data_pedido) FROM pedidos")
X('b', 'Mostre `nome` e o **tamanho** do nome de cada produto.', 'Show `name` and the **length** of each product name.', "SELECT nome, LENGTH(nome) FROM produtos")
X('i', 'Mostre as **3 primeiras letras** do nome de cada cliente (`substr`).', 'Show the **first 3 letters** of each customer name (`substr`).', "SELECT substr(nome, 1, 3) FROM clientes")
X('i', 'Mostre o e-mail dos clientes trocando `@mail.com` por `@dataia.com` (`REPLACE`), só de quem tem e-mail.', 'Show customer emails replacing `@mail.com` with `@dataia.com` (`REPLACE`), only for those with an email.', "SELECT REPLACE(email, '@mail.com', '@dataia.com') FROM clientes WHERE email IS NOT NULL")
X('i', 'Mostre `id` e a data do pedido no formato **dd/mm/aaaa** (`strftime(\'%d/%m/%Y\', ...)`).', 'Show `id` and the order date as **dd/mm/yyyy** (`strftime(\'%d/%m/%Y\', ...)`).', "SELECT id, strftime('%d/%m/%Y', data_pedido) FROM pedidos")
X('a', 'Mostre `id` e a **data prevista de entrega**: data do pedido + 7 dias (`date(data, \'+7 days\')`).', 'Show `id` and the **expected delivery date**: order date + 7 days (`date(d, \'+7 days\')`).', "SELECT id, date(data_pedido, '+7 days') FROM pedidos")
X('a', 'Mostre o **primeiro nome** de cada funcionário (texto antes do espaço) usando `substr` e `instr`.', 'Show each employee\'s **first name** (text before the space) using `substr` and `instr`.', "SELECT substr(nome, 1, instr(nome, ' ') - 1) FROM funcionarios")
X('a', 'Quantos **dias** se passaram entre o cadastro do cliente 1 e o seu primeiro pedido? (`julianday`)', 'How many **days** passed between customer 1 signing up and their first order? (`julianday`)', "SELECT julianday(MIN(p.data_pedido)) - julianday(c.data_cadastro) FROM pedidos p JOIN clientes c ON c.id = p.cliente_id WHERE c.id = 1")
X('p', 'Mostre `nome` e o **domínio** do e-mail (texto depois do @), só de quem tem e-mail.', 'Show `name` and the email **domain** (text after the @), only for those with an email.', "SELECT nome, substr(email, instr(email, '@') + 1) FROM clientes WHERE email IS NOT NULL")
X('p', 'Quantos pedidos houve em cada **dia da semana**? (`strftime(\'%w\', data)`: 0 = domingo), em ordem do dia.', 'How many orders per **weekday**? (`strftime(\'%w\', date)`: 0 = Sunday), in day order.', "SELECT strftime('%w', data_pedido), COUNT(*) FROM pedidos GROUP BY 1 ORDER BY 1", True)
X('p', 'Mostre `nome` e o nome **invertido** no formato "Sobrenome, Nome".', 'Show `name` and the name **reversed** as "Last, First".', "SELECT nome, substr(nome, instr(nome, ' ') + 1) || ', ' || substr(nome, 1, instr(nome, ' ') - 1) FROM clientes")

tema('join', '⋈', 'INNER JOIN', 'INNER JOIN', 'Ligar tabelas pelas chaves.', 'Link tables by their keys.', ['INNER JOIN', 'PRIMARY KEY', 'FOREIGN KEY'],
     'JOIN ... ON tabela_a.chave = tabela_b.id. Use apelidos curtos.', 'JOIN ... ON table_a.key = table_b.id. Use short aliases.')
X('b', 'Mostre o `id` do pedido e o **nome do cliente** que fez cada pedido.', 'Show the order `id` and the **customer name** for each order.', "SELECT p.id, c.nome FROM pedidos p JOIN clientes c ON p.cliente_id = c.id")
X('b', 'Mostre o nome de cada produto e o **nome do fornecedor**.', 'Show each product name and its **supplier name**.', "SELECT p.nome, f.nome FROM produtos p JOIN fornecedores f ON p.fornecedor_id = f.id")
X('b', 'Mostre o nome do produto e a `nota` de cada avaliação.', 'Show the product name and the `rating` of each review.', "SELECT p.nome, a.nota FROM avaliacoes a JOIN produtos p ON a.produto_id = p.id")
X('i', 'Mostre `pedido_id`, nome do produto e `quantidade` de cada item vendido.', 'Show `order_id`, product name and `quantity` of each sold item.', "SELECT i.pedido_id, p.nome, i.quantidade FROM itens_pedido i JOIN produtos p ON i.produto_id = p.id")
X('i', 'Mostre o nome dos produtos fornecidos por empresas do **Brasil**.', 'Show the names of products supplied by companies from **Brazil**.', "SELECT p.nome FROM produtos p JOIN fornecedores f ON p.fornecedor_id = f.id WHERE f.pais = 'Brasil'")
X('i', 'Mostre `id`, `data_pedido` e nome do cliente dos pedidos de clientes **VIP**.', 'Show `id`, `order_date` and customer name of orders from **VIP** customers.', "SELECT p.id, p.data_pedido, c.nome FROM pedidos p JOIN clientes c ON p.cliente_id = c.id WHERE c.vip = 1")
X('a', 'Quantos pedidos fez cada cliente (pelo **nome**)? Do que mais pediu ao que menos; empate por nome.', 'How many orders did each customer place (by **name**)? Most first; ties by name.', "SELECT c.nome, COUNT(*) FROM pedidos p JOIN clientes c ON p.cliente_id = c.id GROUP BY c.id, c.nome ORDER BY COUNT(*) DESC, c.nome", True)
X('a', 'Qual o **faturamento por categoria** (soma de quantidade × preco_unit)?', 'What is the **revenue per category** (sum of quantity × unit_price)?', "SELECT p.categoria, SUM(i.quantidade * i.preco_unit) FROM itens_pedido i JOIN produtos p ON i.produto_id = p.id GROUP BY p.categoria")
X('a', 'Qual a **nota média por fornecedor**? (nome do fornecedor, média com 2 casas)', 'What is the **average rating per supplier**? (supplier name, average with 2 decimals)', "SELECT f.nome, ROUND(AVG(a.nota), 2) FROM avaliacoes a JOIN produtos p ON a.produto_id = p.id JOIN fornecedores f ON p.fornecedor_id = f.id GROUP BY f.nome")
X('p', 'Quanto cada cliente **gastou** no total (pelo nome), só em pedidos `entregue`? Do maior gasto ao menor; empate por nome.', 'How much did each customer **spend** in total (by name), only on `delivered` orders? Highest first; ties by name.', "SELECT c.nome, SUM(i.quantidade * i.preco_unit) AS total_gasto FROM clientes c JOIN pedidos p ON p.cliente_id = c.id JOIN itens_pedido i ON i.pedido_id = p.id WHERE p.status = 'entregue' GROUP BY c.id, c.nome ORDER BY total_gasto DESC, c.nome", True)
X('p', 'Quais **países de fornecedores** venderam mais de 2000 em itens? (país, faturamento)', 'Which **supplier countries** sold more than 2000 in items? (country, revenue)', "SELECT f.pais, SUM(i.quantidade * i.preco_unit) FROM itens_pedido i JOIN produtos p ON i.produto_id = p.id JOIN fornecedores f ON p.fornecedor_id = f.id GROUP BY f.pais HAVING SUM(i.quantidade * i.preco_unit) > 2000")
X('p', 'Mostre o nome do cliente e o nome do produto das avaliações com **nota 5**, em ordem de cliente e produto.', 'Show customer name and product name of reviews with **rating 5**, sorted by customer then product.', "SELECT c.nome, p.nome FROM avaliacoes a JOIN clientes c ON a.cliente_id = c.id JOIN produtos p ON a.produto_id = p.id WHERE a.nota = 5 ORDER BY c.nome, p.nome", True)

tema('outerjoin', '⟕', 'LEFT e RIGHT JOIN', 'LEFT and RIGHT JOIN', 'Manter linhas sem par e achar quem não tem par (anti-join).', 'Keep unmatched rows and find rows with no match (anti-join).', ['LEFT JOIN', 'RIGHT JOIN'],
     'LEFT JOIN mantém tudo da esquerda; sem par, a direita vira NULL. + WHERE direita.id IS NULL = quem não tem par.', 'LEFT JOIN keeps everything on the left; no match → right side NULL. + WHERE right.id IS NULL = rows with no match.')
X('b', 'Mostre **todos** os produtos e o nome do fornecedor (NULL quando não houver).', 'Show **all** products and the supplier name (NULL when none).', "SELECT p.nome, f.nome FROM produtos p LEFT JOIN fornecedores f ON p.fornecedor_id = f.id")
X('b', 'Mostre **todos** os clientes e o `id` de seus pedidos (NULL para quem nunca pediu).', 'Show **all** customers and their order `id`s (NULL for those who never ordered).', "SELECT c.nome, p.id FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id")
X('b', 'Mostre **todos** os fornecedores e os nomes dos seus produtos.', 'Show **all** suppliers and the names of their products.', "SELECT f.nome, p.nome FROM fornecedores f LEFT JOIN produtos p ON p.fornecedor_id = f.id")
X('i', 'Liste o nome dos clientes que **nunca fizeram pedido**.', 'List the names of customers who **never placed an order**.', "SELECT c.nome FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id WHERE p.id IS NULL")
X('i', 'Liste o nome dos fornecedores **sem nenhum produto**.', 'List the names of suppliers with **no products**.', "SELECT f.nome FROM fornecedores f LEFT JOIN produtos p ON p.fornecedor_id = f.id WHERE p.id IS NULL")
X('i', 'Liste o nome dos produtos que **nunca foram vendidos**.', 'List the names of products that **were never sold**.', "SELECT p.nome FROM produtos p LEFT JOIN itens_pedido i ON i.produto_id = p.id WHERE i.id IS NULL")
X('a', 'Quantos pedidos cada cliente fez, **incluindo quem fez zero**? (nome, quantidade) em ordem de nome.', 'How many orders did each customer place, **including zero**? (name, count) by name.', "SELECT c.nome, COUNT(p.id) FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id GROUP BY c.id, c.nome ORDER BY c.nome", True)
X('a', 'Liste o nome dos produtos que **nunca foram avaliados**.', 'List the names of products that **were never reviewed**.', "SELECT p.nome FROM produtos p LEFT JOIN avaliacoes a ON a.produto_id = p.id WHERE a.id IS NULL")
X('a', 'Usando **RIGHT JOIN** a partir de `pedidos`, liste todos os clientes e o `id` dos pedidos deles.', 'Using **RIGHT JOIN** starting from `orders`, list every customer and their order `id`s.', "SELECT c.nome, p.id FROM pedidos p RIGHT JOIN clientes c ON p.cliente_id = c.id")
X('p', 'Quantas **unidades** de cada produto foram vendidas, com **0** para os nunca vendidos? (nome, unidades) em ordem de nome.', 'How many **units** of each product were sold, with **0** for never-sold ones? (name, units) by name.', "SELECT p.nome, COALESCE(SUM(i.quantidade), 0) FROM produtos p LEFT JOIN itens_pedido i ON i.produto_id = p.id GROUP BY p.id, p.nome ORDER BY p.nome", True)
X('p', 'Liste o nome dos clientes que **nunca tiveram um pedido entregue** (podem ter outros status ou nenhum pedido).', 'List customers who **never had a delivered order** (they may have other statuses or no orders).', "SELECT c.nome FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id AND p.status = 'entregue' WHERE p.id IS NULL")
X('p', 'Para cada fornecedor (inclusive sem produtos), mostre o nome e o **estoque total** dos seus produtos (0 quando não tiver).', 'For each supplier (even those without products), show the name and **total stock** of its products (0 when none).', "SELECT f.nome, COALESCE(SUM(p.estoque), 0) FROM fornecedores f LEFT JOIN produtos p ON p.fornecedor_id = f.id GROUP BY f.id, f.nome")

tema('selfjoin', '⇄', 'Self join e vários JOINs', 'Self join and multiple JOINs', 'Uma tabela com ela mesma e cadeias de JOINs.', 'A table joined to itself and chains of JOINs.', ['JOIN'],
     'Para juntar a tabela com ela mesma, use dois apelidos diferentes.', 'To join a table to itself, use two different aliases.')
X('b', 'Mostre o nome de cada funcionário e o **nome do gerente** dele (só quem tem gerente).', 'Show each employee\'s name and their **manager\'s name** (only those with a manager).', "SELECT f.nome, g.nome FROM funcionarios f JOIN funcionarios g ON f.gerente_id = g.id")
X('b', 'Mostre `pedido_id`, nome do cliente e nome do produto de cada item.', 'Show `order_id`, customer name and product name of each item.', "SELECT i.pedido_id, c.nome, p.nome FROM itens_pedido i JOIN pedidos pe ON i.pedido_id = pe.id JOIN clientes c ON pe.cliente_id = c.id JOIN produtos p ON i.produto_id = p.id")
X('i', 'Mostre o nome de **todos** os funcionários e o nome do gerente (NULL para quem não tem).', 'Show the name of **all** employees and their manager\'s name (NULL for those without).', "SELECT f.nome, g.nome FROM funcionarios f LEFT JOIN funcionarios g ON f.gerente_id = g.id")
X('i', 'Quantos **subordinados diretos** tem cada gerente? (nome do gerente, quantidade)', 'How many **direct reports** does each manager have? (manager name, count)', "SELECT g.nome, COUNT(*) FROM funcionarios f JOIN funcionarios g ON f.gerente_id = g.id GROUP BY g.id, g.nome")
X('a', 'Liste os funcionários que **ganham mais que o próprio gerente**.', 'List employees who **earn more than their own manager**.', "SELECT f.nome FROM funcionarios f JOIN funcionarios g ON f.gerente_id = g.id WHERE f.salario > g.salario")
X('a', 'Liste os pares de clientes **da mesma cidade** (nome1, nome2), sem repetir o par e sem parear alguém com ele mesmo.', 'List pairs of customers **from the same city** (name1, name2), without repeating a pair or pairing someone with themself.', "SELECT a.nome, b.nome FROM clientes a JOIN clientes b ON a.cidade = b.cidade AND a.id < b.id")
X('a', 'Mostre o nome de cada funcionário e o nome do **gerente do gerente** (o "avô").', 'Show each employee\'s name and their **manager\'s manager** name.', "SELECT f.nome, gg.nome FROM funcionarios f JOIN funcionarios g ON f.gerente_id = g.id JOIN funcionarios gg ON g.gerente_id = gg.id")
X('p', 'Quais clientes compraram produtos de fornecedores de **mais de um país**? (nome, quantidade de países)', 'Which customers bought products from suppliers in **more than one country**? (name, number of countries)', "SELECT c.nome, COUNT(DISTINCT f.pais) FROM clientes c JOIN pedidos pe ON pe.cliente_id = c.id JOIN itens_pedido i ON i.pedido_id = pe.id JOIN produtos p ON i.produto_id = p.id JOIN fornecedores f ON p.fornecedor_id = f.id GROUP BY c.id, c.nome HAVING COUNT(DISTINCT f.pais) > 1")
X('p', 'Liste os pares de produtos da **mesma categoria** onde o primeiro é **mais caro** que o segundo (nome1, nome2), só da categoria `Livros`.', 'List pairs of products in the **same category** where the first is **pricier** than the second (name1, name2), only `Books`.', "SELECT a.nome, b.nome FROM produtos a JOIN produtos b ON a.categoria = b.categoria AND a.preco > b.preco WHERE a.categoria = 'Livros'")
X('p', 'Quais clientes avaliaram um produto que **nunca compraram**? (nome do cliente, nome do produto)', 'Which customers reviewed a product they **never bought**? (customer name, product name)', "SELECT c.nome, p.nome FROM avaliacoes a JOIN clientes c ON a.cliente_id = c.id JOIN produtos p ON a.produto_id = p.id LEFT JOIN (SELECT pe.cliente_id, i.produto_id FROM pedidos pe JOIN itens_pedido i ON i.pedido_id = pe.id) comp ON comp.cliente_id = a.cliente_id AND comp.produto_id = a.produto_id WHERE comp.cliente_id IS NULL")

tema('subquery', '⊂', 'Subconsultas', 'Subqueries', 'Escalares, IN, NOT IN, EXISTS e correlacionadas.', 'Scalar, IN, NOT IN, EXISTS and correlated.', ['SUBQUERY', 'IN', 'NOT IN', 'EXISTS'],
     'A subconsulta fica entre parênteses e roda primeiro. Cuidado com NULL no NOT IN!', 'The subquery goes in parentheses and runs first. Watch out for NULL in NOT IN!')
X('b', 'Liste `nome` e `preco` dos produtos **mais caros que a média**.', 'List `name` and `price` of products **pricier than average**.', "SELECT nome, preco FROM produtos WHERE preco > (SELECT AVG(preco) FROM produtos)")
X('b', 'Mostre `nome` e `salario` de quem tem o **maior salário** (use subconsulta com MAX).', 'Show `name` and `salary` of whoever has the **highest salary** (use a subquery with MAX).', "SELECT nome, salario FROM funcionarios WHERE salario = (SELECT MAX(salario) FROM funcionarios)")
X('b', 'Liste o nome dos clientes que **fizeram algum pedido** (use `IN`).', 'List the names of customers who **placed an order** (use `IN`).', "SELECT nome FROM clientes WHERE id IN (SELECT cliente_id FROM pedidos)")
X('i', 'Liste o nome dos clientes que **nunca fizeram pedido** (use `NOT IN`).', 'List customers who **never placed an order** (use `NOT IN`).', "SELECT nome FROM clientes WHERE id NOT IN (SELECT cliente_id FROM pedidos)")
X('i', 'Liste o nome dos produtos que **já foram avaliados** (use `EXISTS`).', 'List products that **have been reviewed** (use `EXISTS`).', "SELECT p.nome FROM produtos p WHERE EXISTS (SELECT 1 FROM avaliacoes a WHERE a.produto_id = p.id)")
X('i', 'Liste o nome dos produtos de fornecedores do **Brasil**, usando subconsulta (sem JOIN).', 'List products from **Brazilian** suppliers using a subquery (no JOIN).', "SELECT nome FROM produtos WHERE fornecedor_id IN (SELECT id FROM fornecedores WHERE pais = 'Brasil')")
X('a', 'Liste o nome dos produtos cujo preço é **maior que a média da própria categoria** (correlacionada).', 'List products priced **above their own category\'s average** (correlated).', "SELECT p.nome FROM produtos p WHERE p.preco > (SELECT AVG(p2.preco) FROM produtos p2 WHERE p2.categoria = p.categoria)")
X('a', 'Mostre `nome` de cada cliente e a **quantidade de pedidos** dele numa subconsulta no SELECT.', 'Show each customer `name` and their **order count** using a subquery in SELECT.', "SELECT c.nome, (SELECT COUNT(*) FROM pedidos p WHERE p.cliente_id = c.id) FROM clientes c")
X('a', 'Liste o nome dos fornecedores **sem produtos com estoque**, usando `NOT EXISTS` (inclui os sem produto).', 'List suppliers with **no products in stock**, using `NOT EXISTS` (includes those without products).', "SELECT f.nome FROM fornecedores f WHERE NOT EXISTS (SELECT 1 FROM produtos p WHERE p.fornecedor_id = f.id AND p.estoque > 0)")
X('p', 'Qual a **média de pedidos por cliente** (só clientes que pediram)? Use uma subconsulta no FROM.', 'What is the **average number of orders per customer** (only those who ordered)? Use a subquery in FROM.', "SELECT AVG(qtd) FROM (SELECT cliente_id, COUNT(*) AS qtd FROM pedidos GROUP BY cliente_id)")
X('p', 'Mostre o produto **mais caro de cada categoria**: categoria, nome, preço (correlacionada).', 'Show the **priciest product in each category**: category, name, price (correlated).', "SELECT p.categoria, p.nome, p.preco FROM produtos p WHERE p.preco = (SELECT MAX(p2.preco) FROM produtos p2 WHERE p2.categoria = p.categoria)")
X('p', 'Liste os clientes cujo **gasto total** passa da **média de gasto** dos clientes que compraram. (nome, gasto)', 'List customers whose **total spend** is above the **average spend** of buyers. (name, spend)', "SELECT c.nome, SUM(i.quantidade * i.preco_unit) FROM clientes c JOIN pedidos p ON p.cliente_id = c.id JOIN itens_pedido i ON i.pedido_id = p.id GROUP BY c.id, c.nome HAVING SUM(i.quantidade * i.preco_unit) > (SELECT AVG(t) FROM (SELECT SUM(i2.quantidade * i2.preco_unit) AS t FROM pedidos p2 JOIN itens_pedido i2 ON i2.pedido_id = p2.id GROUP BY p2.cliente_id))")

tema('conjuntos', '∪', 'UNION, INTERSECT, EXCEPT', 'UNION, INTERSECT, EXCEPT', 'Combinar resultados de consultas.', 'Combine query results.', ['UNION', 'UNION ALL'],
     'As consultas precisam ter o mesmo número de colunas. UNION remove repetidos; UNION ALL não.', 'Queries need the same number of columns. UNION removes duplicates; UNION ALL does not.')
X('b', 'Liste numa coluna só os **nomes de clientes e de funcionários** (sem repetidos).', 'List in one column the **names of customers and employees** (no duplicates).', "SELECT nome FROM clientes UNION SELECT nome FROM funcionarios")
X('b', 'Liste as **cidades** dos clientes junto com os **países** dos fornecedores (UNION).', 'List customer **cities** together with supplier **countries** (UNION).', "SELECT cidade FROM clientes UNION SELECT pais FROM fornecedores")
X('i', 'Liste os `cliente_id` que fizeram pedido **e** avaliaram algum produto (`INTERSECT`).', 'List `customer_id`s that ordered **and** reviewed a product (`INTERSECT`).', "SELECT cliente_id FROM pedidos INTERSECT SELECT cliente_id FROM avaliacoes")
X('i', 'Liste os `id` de clientes que **nunca fizeram pedido** (`EXCEPT`).', 'List customer `id`s that **never ordered** (`EXCEPT`).', "SELECT id FROM clientes EXCEPT SELECT cliente_id FROM pedidos")
X('i', 'Liste os `produto_id` vendidos **ou** avaliados, mantendo repetições (`UNION ALL`). Conte quantas linhas dá.', 'List `product_id`s sold **or** reviewed, keeping repeats (`UNION ALL`). Count the rows.', "SELECT COUNT(*) FROM (SELECT produto_id FROM itens_pedido UNION ALL SELECT produto_id FROM avaliacoes)")
X('a', "Monte uma lista de contatos: nome e a origem `'cliente'` ou `'funcionario'`, em ordem de nome.", "Build a contact list: name and source `'customer'` or `'employee'`, sorted by name.", "SELECT nome, 'cliente' FROM clientes UNION ALL SELECT nome, 'funcionario' FROM funcionarios ORDER BY nome", True)
X('a', 'Liste os produtos que foram **avaliados mas nunca vendidos** (nomes, use `EXCEPT` com ids e depois JOIN... ou só os ids).', 'List `product_id`s that were **reviewed but never sold** (use `EXCEPT`).', "SELECT produto_id FROM avaliacoes EXCEPT SELECT produto_id FROM itens_pedido")
X('a', 'Liste os estados que têm **clientes VIP e não VIP** ao mesmo tempo (`INTERSECT`).', 'List states that have **both VIP and non-VIP** customers (`INTERSECT`).', "SELECT estado FROM clientes WHERE vip = 1 INTERSECT SELECT estado FROM clientes WHERE vip = 0")
X('p', 'Qual o **total de pessoas** (clientes + funcionários) por inicial do nome? (inicial, quantidade) em ordem.', 'What is the **total people** (customers + employees) per name initial? (initial, count) sorted.', "SELECT substr(nome, 1, 1), COUNT(*) FROM (SELECT nome FROM clientes UNION ALL SELECT nome FROM funcionarios) GROUP BY 1 ORDER BY 1", True)
X('p', 'Liste os clientes que compraram em **janeiro E em dezembro** de 2024 (`cliente_id`).', 'List customers who bought in **January AND December** 2024 (`customer_id`).', "SELECT cliente_id FROM pedidos WHERE data_pedido LIKE '2024-01%' INTERSECT SELECT cliente_id FROM pedidos WHERE data_pedido LIKE '2024-12%'")

tema('cte', '⟲', 'WITH (CTE)', 'WITH (CTE)', 'Consultas temporárias com nome para organizar passos.', 'Named temporary queries to organize steps.', ['WITH'],
     'WITH nome AS (SELECT ...) SELECT ... FROM nome. Dá para ter várias CTEs separadas por vírgula.', 'WITH name AS (SELECT ...) SELECT ... FROM name. You can chain several CTEs with commas.')
X('b', 'Com uma CTE `caros` dos produtos acima de 500, liste o nome deles.', 'With a CTE `pricey` of products above 500, list their names.', "WITH caros AS (SELECT * FROM produtos WHERE preco > 500) SELECT nome FROM caros")
X('b', 'Com uma CTE com o faturamento por pedido, mostre os pedidos com faturamento **acima de 800**.', 'With a CTE of revenue per order, show orders with revenue **above 800**.', "WITH fat AS (SELECT pedido_id, SUM(quantidade * preco_unit) AS total FROM itens_pedido GROUP BY pedido_id) SELECT pedido_id, total FROM fat WHERE total > 800")
X('i', 'Com uma CTE do gasto por cliente, mostre o nome e o gasto dos **3 que mais gastaram**.', 'With a CTE of spend per customer, show name and spend of the **top 3 spenders**.', "WITH g AS (SELECT p.cliente_id, SUM(i.quantidade * i.preco_unit) AS total FROM pedidos p JOIN itens_pedido i ON i.pedido_id = p.id GROUP BY p.cliente_id) SELECT c.nome, g.total FROM g JOIN clientes c ON c.id = g.cliente_id ORDER BY g.total DESC LIMIT 3", True)
X('i', 'Com uma CTE do salário médio por departamento, liste os funcionários que ganham **acima da média do seu departamento**.', 'With a CTE of average salary per department, list employees earning **above their department average**.', "WITH m AS (SELECT departamento, AVG(salario) AS media FROM funcionarios GROUP BY departamento) SELECT f.nome FROM funcionarios f JOIN m ON m.departamento = f.departamento WHERE f.salario > m.media")
X('a', 'Use **duas CTEs**: vendas por produto e nota média por produto. Mostre nome, unidades vendidas e nota média dos produtos que têm as duas.', 'Use **two CTEs**: sales per product and average rating per product. Show name, units sold and average rating of products that have both.', "WITH v AS (SELECT produto_id, SUM(quantidade) AS vendidos FROM itens_pedido GROUP BY produto_id), n AS (SELECT produto_id, AVG(nota) AS media FROM avaliacoes GROUP BY produto_id) SELECT p.nome, v.vendidos, n.media FROM v JOIN n ON n.produto_id = v.produto_id JOIN produtos p ON p.id = v.produto_id")
X('a', 'Com uma CTE do número de pedidos por mês, mostre o **mês com mais pedidos** (mês, quantidade); empate pelo menor mês.', 'With a CTE of orders per month, show the **busiest month** (month, count); ties by earliest month.', "WITH m AS (SELECT strftime('%m', data_pedido) AS mes, COUNT(*) AS qtd FROM pedidos GROUP BY mes) SELECT mes, qtd FROM m ORDER BY qtd DESC, mes LIMIT 1", True)
X('p', 'CTE **recursiva**: gere os números de 1 a 10.', '**Recursive** CTE: generate the numbers 1 to 10.', "WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n WHERE x < 10) SELECT x FROM n", True)
X('p', 'CTE **recursiva**: liste todos que estão **abaixo de Renato Cruz** (id 2) na hierarquia, em qualquer nível.', '**Recursive** CTE: list everyone **under Renato Cruz** (id 2) in the hierarchy, at any level.', "WITH RECURSIVE sub(id, nome) AS (SELECT id, nome FROM funcionarios WHERE gerente_id = 2 UNION ALL SELECT f.id, f.nome FROM funcionarios f JOIN sub s ON f.gerente_id = s.id) SELECT nome FROM sub")
X('p', 'Com CTEs, calcule a **porcentagem do faturamento** de cada categoria sobre o total (categoria, % com 1 casa), da maior para a menor.', 'With CTEs, compute each category\'s **share of revenue** (category, % with 1 decimal), highest first.', "WITH c AS (SELECT p.categoria, SUM(i.quantidade * i.preco_unit) AS total FROM itens_pedido i JOIN produtos p ON p.id = i.produto_id GROUP BY p.categoria), t AS (SELECT SUM(total) AS geral FROM c) SELECT c.categoria, ROUND(100.0 * c.total / t.geral, 1) AS percentual FROM c, t ORDER BY percentual DESC", True)

tema('window', '▦', 'Funções de janela', 'Window functions', 'ROW_NUMBER, RANK, DENSE_RANK, SUM OVER, LAG, LEAD, PARTITION BY.', 'ROW_NUMBER, RANK, DENSE_RANK, SUM OVER, LAG, LEAD, PARTITION BY.', ['OVER'],
     'Funções de janela calculam sem juntar as linhas. PARTITION BY reinicia por grupo.', 'Window functions compute without collapsing rows. PARTITION BY restarts per group.')
X('b', 'Numere os produtos por preço, do mais caro ao mais barato (`ROW_NUMBER`): nome, preço, posição.', 'Number the products by price, priciest first (`ROW_NUMBER`): name, price, position.', "SELECT nome, preco, ROW_NUMBER() OVER (ORDER BY preco DESC) AS posicao FROM produtos ORDER BY posicao", True)
X('b', 'Mostre `nome`, `salario` e o **ranking** de salário (`RANK`, maior = 1).', 'Show `name`, `salary` and the salary **ranking** (`RANK`, highest = 1).', "SELECT nome, salario, RANK() OVER (ORDER BY salario DESC) AS ranking FROM funcionarios ORDER BY ranking, nome", True)
X('i', 'Mostre `nome`, `categoria`, `preco` e a posição do produto **dentro da sua categoria** (mais caro = 1).', 'Show `name`, `category`, `price` and the product\'s position **within its category** (priciest = 1).', "SELECT nome, categoria, preco, ROW_NUMBER() OVER (PARTITION BY categoria ORDER BY preco DESC) AS posicao FROM produtos ORDER BY categoria, posicao", True)
X('i', 'Mostre `nome`, `departamento`, `salario` e o **salário médio do departamento** ao lado (AVG OVER).', 'Show `name`, `department`, `salary` and the **department average** beside it (AVG OVER).', "SELECT nome, departamento, salario, AVG(salario) OVER (PARTITION BY departamento) FROM funcionarios")
X('a', 'Mostre `id`, `data_pedido` e a **quantidade acumulada** de pedidos ao longo do tempo (COUNT OVER ORDER BY).', 'Show `id`, `order_date` and the **running count** of orders over time (COUNT OVER ORDER BY).', "SELECT id, data_pedido, COUNT(*) OVER (ORDER BY data_pedido) AS acumulado FROM pedidos ORDER BY data_pedido", True)
X('a', 'Mostre `id`, `data_pedido` e a **data do pedido anterior** do mesmo cliente (`LAG`), para o cliente 1.', 'Show `id`, `order_date` and the **previous order date** for the same customer (`LAG`), for customer 1.', "SELECT id, data_pedido, LAG(data_pedido) OVER (ORDER BY data_pedido) AS anterior FROM pedidos WHERE cliente_id = 1 ORDER BY data_pedido", True)
X('a', 'Mostre `nome`, `salario` e o `DENSE_RANK` do salário dentro de cada departamento.', 'Show `name`, `salary` and the salary `DENSE_RANK` within each department.', "SELECT nome, departamento, salario, DENSE_RANK() OVER (PARTITION BY departamento ORDER BY salario DESC) AS ranking FROM funcionarios ORDER BY departamento, ranking, nome", True)
X('p', 'Mostre só o **produto mais caro de cada categoria** usando ROW_NUMBER numa CTE (categoria, nome, preço).', 'Show only the **priciest product per category** using ROW_NUMBER in a CTE (category, name, price).', "WITH r AS (SELECT categoria, nome, preco, ROW_NUMBER() OVER (PARTITION BY categoria ORDER BY preco DESC) AS linha FROM produtos) SELECT categoria, nome, preco FROM r WHERE linha = 1 ORDER BY categoria", True)
X('p', 'Faturamento por mês e o **faturamento acumulado** no ano (mês, faturamento, acumulado).', 'Revenue per month and the **running revenue** for the year (month, revenue, running total).', "WITH m AS (SELECT strftime('%m', p.data_pedido) AS mes, SUM(i.quantidade * i.preco_unit) AS faturamento FROM pedidos p JOIN itens_pedido i ON i.pedido_id = p.id GROUP BY mes) SELECT mes, faturamento, SUM(faturamento) OVER (ORDER BY mes) AS acumulado FROM m ORDER BY mes", True)
X('p', 'Para cada funcionário, mostre o salário e a **diferença para o próximo salário mais alto** do mesmo departamento (`LEAD`, ordem crescente).', 'For each employee, show the salary and the **gap to the next higher salary** in the same department (`LEAD`, ascending).', "SELECT nome, departamento, salario, LEAD(salario) OVER (PARTITION BY departamento ORDER BY salario) - salario AS diferenca FROM funcionarios ORDER BY departamento, salario", True)

tema('insert', '＋', 'INSERT', 'INSERT', 'Criar linhas novas, uma ou várias, e a partir de consultas.', 'Create new rows, one or many, and from queries.', ['INSERT INTO', 'INSERT SELECT'],
     'Liste as colunas antes do VALUES. O id é criado sozinho.', 'List the columns before VALUES. The id is created automatically.')
X('b', "Cadastre o fornecedor `PlayCorp`, do país `Japao`.", "Add the supplier `PlayCorp`, from `Japan`.", "INSERT INTO fornecedores (nome, pais) VALUES ('PlayCorp', 'Japao')")
X('b', "Cadastre o cliente `Ursula Lins`, sem e-mail, de `Natal`/`RN`, cadastrada em `2024-09-01`, não VIP.", "Add the customer `Ursula Lins`, no email, from `Natal`/`RN`, signed up `2024-09-01`, not VIP.", "INSERT INTO clientes (nome, email, cidade, estado, data_cadastro, vip) VALUES ('Ursula Lins', NULL, 'Natal', 'RN', '2024-09-01', 0)")
X('b', "Cadastre o produto `Mochila`, categoria `Moda`, preço 159.9, estoque 12, fornecedor 5.", "Add the product `Backpack`, category `Fashion`, price 159.9, stock 12, supplier 5.", "INSERT INTO produtos (nome, categoria, preco, estoque, fornecedor_id) VALUES ('Mochila', 'Moda', 159.9, 12, 5)")
X('i', "Cadastre **dois** produtos num único INSERT: `Caneca` (Casa, 39.9, 60, fornecedor 4) e `Mesa Digital` (Eletronicos, 899, 6, fornecedor 2).", "Add **two** products in one INSERT: `Mug` (Home, 39.9, 60, supplier 4) and `Drawing Tablet` (Electronics, 899, 6, supplier 2).", "INSERT INTO produtos (nome, categoria, preco, estoque, fornecedor_id) VALUES ('Caneca', 'Casa', 39.9, 60, 4), ('Mesa Digital', 'Eletronicos', 899, 6, 2)")
X('i', "Registre uma avaliação do cliente 20 para o produto 13, nota 4, sem comentário.", "Record a review from customer 20 for product 13, rating 4, no comment.", "INSERT INTO avaliacoes (produto_id, cliente_id, nota, comentario) VALUES (13, 20, 4, NULL)")
X('i', "Crie o pedido do cliente 9 em `2024-12-30`, status `pendente`, sem frete e sem cupom.", "Create an order for customer 9 on `2024-12-30`, status `pending`, no shipping and no coupon.", "INSERT INTO pedidos (cliente_id, data_pedido, status, frete, cupom) VALUES (9, '2024-12-30', 'pendente', NULL, NULL)")
X('a', "Para cada cliente que **nunca avaliou nada**, insira uma avaliação nota 5 do produto 1 sem comentário (`INSERT ... SELECT`).", "For every customer who **never reviewed anything**, insert a rating-5 review of product 1 with no comment (`INSERT ... SELECT`).", "INSERT INTO avaliacoes (produto_id, cliente_id, nota, comentario) SELECT 1, id, 5, NULL FROM clientes WHERE id NOT IN (SELECT cliente_id FROM avaliacoes)")
X('a', "Reponha o estoque: insira um item no pedido 26 com 1 unidade de cada produto **esgotado**, pelo preço atual (`INSERT ... SELECT`).", "Restock: insert into order 26 one unit of every **sold-out** product at its current price (`INSERT ... SELECT`).", "INSERT INTO itens_pedido (pedido_id, produto_id, quantidade, preco_unit) SELECT 26, id, 1, preco FROM produtos WHERE estoque = 0")
X('p', "Crie a tabela `clientes_vip` com `id` e `nome` (INTEGER e TEXT) e preencha com os clientes VIP, numa só execução.", "Create the table `vip_customers` with `id` and `name` (INTEGER and TEXT) and fill it with VIP customers, in one run.", "CREATE TABLE clientes_vip (id INTEGER, nome TEXT); INSERT INTO clientes_vip (id, nome) SELECT id, nome FROM clientes WHERE vip = 1", verificar=["SELECT * FROM clientes_vip ORDER BY 1"])
X('p', "Copie os pedidos **cancelados** para uma nova tabela `arquivo_pedidos` usando `CREATE TABLE ... AS SELECT`.", "Copy the **cancelled** orders into a new table `order_archive` using `CREATE TABLE ... AS SELECT`.", "CREATE TABLE arquivo_pedidos AS SELECT * FROM pedidos WHERE status = 'cancelado'", verificar=["SELECT * FROM arquivo_pedidos ORDER BY 1"])

tema('update', '✎', 'UPDATE', 'UPDATE', 'Alterar valores com segurança usando WHERE.', 'Change values safely using WHERE.', ['UPDATE'],
     'SEM WHERE, todas as linhas mudam! Teste o WHERE com um SELECT antes.', 'WITHOUT WHERE, every row changes! Test the WHERE with a SELECT first.')
X('b', "Mude o status do pedido **9** para `enviado`.", "Change order **9**'s status to `shipped`.", "UPDATE pedidos SET status = 'enviado' WHERE id = 9")
X('b', "Dê o e-mail `bruno@mail.com` ao cliente **2**.", "Give customer **2** the email `bruno@mail.com`.", "UPDATE clientes SET email = 'bruno@mail.com' WHERE id = 2")
X('b', "Torne VIP (vip = 1) o cliente de id **12**.", "Make customer **12** a VIP (vip = 1).", "UPDATE clientes SET vip = 1 WHERE id = 12")
X('i', "Reponha para **10** o estoque de todos os produtos **esgotados**.", "Set the stock of every **sold-out** product to **10**.", "UPDATE produtos SET estoque = 10 WHERE estoque = 0")
X('i', "Aumente em **10%** o preço de todos os produtos da categoria `Livros`.", "Raise the price of every `Books` product by **10%**.", "UPDATE produtos SET preco = preco * 1.1 WHERE categoria = 'Livros'")
X('i', "Troque o frete NULL por **0** em todos os pedidos.", "Replace NULL shipping with **0** on every order.", "UPDATE pedidos SET frete = 0 WHERE frete IS NULL")
X('a', "Dê **5% de aumento** a quem ganha **menos de 5000**, arredondando o salário para inteiro (`ROUND`).", "Give a **5% raise** to everyone earning **under 5000**, rounding the salary to an integer (`ROUND`).", "UPDATE funcionarios SET salario = ROUND(salario * 1.05) WHERE salario < 5000")
X('a', "Atualize **duas colunas**: o pedido 17 passa a `enviado` com frete **25**.", "Update **two columns**: order 17 becomes `shipped` with shipping **25**.", "UPDATE pedidos SET status = 'enviado', frete = 25 WHERE id = 17")
X('a', "Coloque estoque **0** nos produtos que **nunca foram vendidos**.", "Set stock to **0** for products that **were never sold**.", "UPDATE produtos SET estoque = 0 WHERE id NOT IN (SELECT produto_id FROM itens_pedido)")
X('p', "Torne VIP todo cliente que gastou **mais de 3000** no total (subconsulta com GROUP BY/HAVING).", "Make VIP every customer who spent **more than 3000** in total (subquery with GROUP BY/HAVING).", "UPDATE clientes SET vip = 1 WHERE id IN (SELECT p.cliente_id FROM pedidos p JOIN itens_pedido i ON i.pedido_id = p.id GROUP BY p.cliente_id HAVING SUM(i.quantidade * i.preco_unit) > 3000)")
X('p', "Corrija o `preco_unit` de cada item para o **preço atual** do produto (subconsulta correlacionada).", "Fix each item's `unit_price` to the product's **current price** (correlated subquery).", "UPDATE itens_pedido SET preco_unit = (SELECT preco FROM produtos WHERE produtos.id = itens_pedido.produto_id)", preparo="UPDATE produtos SET preco = preco + 1 WHERE categoria = 'Jogos'")
X('p', "Use `CASE` num UPDATE: estoque < 5 vira **20**, estoque entre 5 e 9 vira **15**, os outros ficam iguais.", "Use `CASE` in an UPDATE: stock < 5 becomes **20**, stock 5–9 becomes **15**, others unchanged.", "UPDATE produtos SET estoque = CASE WHEN estoque < 5 THEN 20 WHEN estoque < 10 THEN 15 ELSE estoque END")

tema('delete', '✕', 'DELETE', 'DELETE', 'Apagar linhas com precisão.', 'Delete rows precisely.', ['DELETE'],
     'SEM WHERE, apaga TUDO. Rode antes um SELECT com o mesmo WHERE.', 'WITHOUT WHERE, it deletes EVERYTHING. Run a SELECT with the same WHERE first.')
X('b', "Apague a avaliação de id **4**.", "Delete review **4**.", "DELETE FROM avaliacoes WHERE id = 4")
X('b', "Apague todos os pedidos **cancelados**.", "Delete every **cancelled** order.", "DELETE FROM pedidos WHERE status = 'cancelado'")
X('b', "Apague as avaliações com **nota 1**.", "Delete reviews with **rating 1**.", "DELETE FROM avaliacoes WHERE nota = 1")
X('i', "Apague os fornecedores **sem nenhum produto**.", "Delete suppliers with **no products**.", "DELETE FROM fornecedores WHERE id NOT IN (SELECT fornecedor_id FROM produtos WHERE fornecedor_id IS NOT NULL)")
X('i', "Apague as avaliações **sem comentário** com nota **menor que 4**.", "Delete reviews **without a comment** and rating **below 4**.", "DELETE FROM avaliacoes WHERE comentario IS NULL AND nota < 4")
X('i', "Apague os itens dos pedidos **pendentes**.", "Delete the items of **pending** orders.", "DELETE FROM itens_pedido WHERE pedido_id IN (SELECT id FROM pedidos WHERE status = 'pendente')")
X('a', "Apague os clientes que **nunca fizeram pedido** e **não têm e-mail**.", "Delete customers who **never ordered** and **have no email**.", "DELETE FROM clientes WHERE email IS NULL AND id NOT IN (SELECT cliente_id FROM pedidos)")
X('a', "Apague os produtos **esgotados que nunca foram vendidos**.", "Delete **sold-out products that were never sold**.", "DELETE FROM produtos WHERE estoque = 0 AND id NOT IN (SELECT produto_id FROM itens_pedido)", preparo="UPDATE produtos SET estoque = 0 WHERE id = 20")
X('p', "Apague os itens e depois os pedidos **cancelados** (dois comandos, nessa ordem).", "Delete the items and then the **cancelled** orders (two commands, in that order).", "DELETE FROM itens_pedido WHERE pedido_id IN (SELECT id FROM pedidos WHERE status = 'cancelado'); DELETE FROM pedidos WHERE status = 'cancelado'")
X('p', "Mantenha só a avaliação **mais recente** (maior id) de cada par cliente+produto; apague as duplicadas.", "Keep only the **latest** review (highest id) per customer+product pair; delete duplicates.", "DELETE FROM avaliacoes WHERE id NOT IN (SELECT MAX(id) FROM avaliacoes GROUP BY cliente_id, produto_id)", preparo="INSERT INTO avaliacoes (produto_id, cliente_id, nota, comentario) VALUES (1, 1, 3, 'Bom'), (8, 7, 4, NULL)")

tema('transacao', '⟳', 'Transações', 'Transactions', 'BEGIN, COMMIT, ROLLBACK: tudo ou nada.', 'BEGIN, COMMIT, ROLLBACK: all or nothing.', ['BEGIN', 'COMMIT', 'ROLLBACK'],
     'BEGIN abre; COMMIT confirma; ROLLBACK desfaz tudo desde o BEGIN.', 'BEGIN opens; COMMIT confirms; ROLLBACK undoes everything since BEGIN.')
X('b', "Numa transação, mude o status do pedido 26 para `cancelado` e confirme com COMMIT.", "In a transaction, set order 26's status to `cancelled` and confirm with COMMIT.", "BEGIN TRANSACTION; UPDATE pedidos SET status = 'cancelado' WHERE id = 26; COMMIT;", exige=['BEGIN', 'COMMIT'])
X('b', "Teste zerar o estoque de **todos** os produtos e **desfaça** com ROLLBACK. Nada pode mudar.", "Test zeroing the stock of **all** products and **undo** it with ROLLBACK. Nothing may change.", "BEGIN TRANSACTION; UPDATE produtos SET estoque = 0; ROLLBACK;", verificar=["SELECT * FROM produtos ORDER BY 1"], exige=['BEGIN', 'ROLLBACK'])
X('i', "Numa transação: apague a avaliação 13 **e** insira uma nova avaliação do cliente 18 para o produto 18, nota 3, comentário `Regular`. Confirme.", "In a transaction: delete review 13 **and** insert a new review from customer 18 for product 18, rating 3, comment `Okay`. Commit.", "BEGIN TRANSACTION; DELETE FROM avaliacoes WHERE id = 13; INSERT INTO avaliacoes (produto_id, cliente_id, nota, comentario) VALUES (18, 18, 3, 'Regular'); COMMIT;", exige=['BEGIN', 'COMMIT'])
X('i', "Transfira 2 unidades de estoque do produto 5 para o produto 6 numa transação (duas atualizações) e confirme.", "Move 2 units of stock from product 5 to product 6 in a transaction (two updates) and commit.", "BEGIN TRANSACTION; UPDATE produtos SET estoque = estoque - 2 WHERE id = 5; UPDATE produtos SET estoque = estoque + 2 WHERE id = 6; COMMIT;", exige=['BEGIN', 'COMMIT'])
X('a', "Registre uma venda completa: crie o pedido do cliente 20 (`2024-12-31`, `pendente`, frete 10, sem cupom), o item (pedido recém-criado, produto 5, 2 unidades, 79.9) e baixe 2 do estoque do produto 5. Tudo numa transação. Dica: `last_insert_rowid()`.", "Record a full sale: create customer 20's order (`2024-12-31`, `pending`, shipping 10, no coupon), its item (the new order, product 5, 2 units, 79.9) and take 2 off product 5's stock. All in one transaction. Tip: `last_insert_rowid()`.", "BEGIN TRANSACTION; INSERT INTO pedidos (cliente_id, data_pedido, status, frete, cupom) VALUES (20, '2024-12-31', 'pendente', 10, NULL); INSERT INTO itens_pedido (pedido_id, produto_id, quantidade, preco_unit) VALUES (last_insert_rowid(), 5, 2, 79.9); UPDATE produtos SET estoque = estoque - 2 WHERE id = 5; COMMIT;", exige=['BEGIN', 'COMMIT'])
X('a', "Abra uma transação, apague **todos** os pedidos, perceba o erro e desfaça com ROLLBACK; depois (fora da transação) apague só os `cancelado`.", "Open a transaction, delete **all** orders, notice the mistake and ROLLBACK; then (outside it) delete only the `cancelled` ones.", "BEGIN TRANSACTION; DELETE FROM pedidos; ROLLBACK; DELETE FROM pedidos WHERE status = 'cancelado';", verificar=["SELECT * FROM pedidos ORDER BY 1"], exige=['BEGIN', 'ROLLBACK'])
X('p', "Use um **SAVEPOINT**: numa transação, aumente 10% os preços de `Moda`, crie o savepoint `antes_jogos`, aumente 50% os de `Jogos`, volte ao savepoint (`ROLLBACK TO`) e confirme.", "Use a **SAVEPOINT**: in a transaction, raise `Fashion` prices 10%, create savepoint `before_games`, raise `Games` 50%, roll back to the savepoint (`ROLLBACK TO`) and commit.", "BEGIN TRANSACTION; UPDATE produtos SET preco = preco * 1.1 WHERE categoria = 'Moda'; SAVEPOINT antes_jogos; UPDATE produtos SET preco = preco * 1.5 WHERE categoria = 'Jogos'; ROLLBACK TO antes_jogos; COMMIT;", verificar=["SELECT * FROM produtos ORDER BY 1"], exige=['SAVEPOINT', 'ROLLBACK TO', 'COMMIT'])
X('p', "Feche o ano numa transação: mova os pedidos `entregue` de antes de julho para `arquivo_pedidos` (crie a tabela com `CREATE TABLE ... AS SELECT`), apague os itens e os pedidos movidos e confirme.", "Close the year in a transaction: move `delivered` orders before July into `order_archive` (create it with `CREATE TABLE ... AS SELECT`), delete the moved items and orders, then commit.", "BEGIN TRANSACTION; CREATE TABLE arquivo_pedidos AS SELECT * FROM pedidos WHERE status = 'entregue' AND data_pedido < '2024-07-01'; DELETE FROM itens_pedido WHERE pedido_id IN (SELECT id FROM arquivo_pedidos); DELETE FROM pedidos WHERE id IN (SELECT id FROM arquivo_pedidos); COMMIT;", verificar=["SELECT * FROM arquivo_pedidos ORDER BY 1", "SELECT * FROM pedidos ORDER BY 1", "SELECT COUNT(*) FROM itens_pedido"], exige=['BEGIN', 'COMMIT'])

tema('ddl', '⌂', 'CREATE, ALTER e DROP TABLE', 'CREATE, ALTER and DROP TABLE', 'Criar estruturas: tipos, chaves, restrições.', 'Build structures: types, keys, constraints.', ['CREATE TABLE', 'ALTER TABLE', 'DROP TABLE'],
     'CREATE TABLE nome (coluna TIPO restrições, ...). PRIMARY KEY, NOT NULL, REFERENCES.', 'CREATE TABLE name (column TYPE constraints, ...). PRIMARY KEY, NOT NULL, REFERENCES.')
X('b', "Crie a tabela `cupons` com `codigo` (TEXT, chave primária) e `desconto` (INTEGER).", "Create the table `coupons` with `code` (TEXT, primary key) and `discount` (INTEGER).", "CREATE TABLE cupons (codigo TEXT PRIMARY KEY, desconto INTEGER)")
X('b', "Adicione a coluna `telefone` (TEXT) à tabela `clientes`.", "Add the column `phone` (TEXT) to the `customers` table.", "ALTER TABLE clientes ADD COLUMN telefone TEXT")
X('b', "Apague a tabela `avaliacoes`.", "Drop the `reviews` table.", "DROP TABLE avaliacoes")
X('i', "Crie `enderecos` com: `id` INTEGER chave primária, `cliente_id` INTEGER, `rua` TEXT **NOT NULL** e `cep` TEXT.", "Create `addresses` with: `id` INTEGER primary key, `customer_id` INTEGER, `street` TEXT **NOT NULL** and `zip_code` TEXT.", "CREATE TABLE enderecos (id INTEGER PRIMARY KEY, cliente_id INTEGER, rua TEXT NOT NULL, cep TEXT)")
X('i', "Adicione a coluna `ativo` (INTEGER) com valor **padrão 1** em `produtos` (`DEFAULT 1`) e confira que todos ficaram com 1.", "Add the column `active` (INTEGER) with **default 1** to `products` (`DEFAULT 1`).", "ALTER TABLE produtos ADD COLUMN ativo INTEGER DEFAULT 1", verificar=[tinfo('produtos'), "SELECT SUM(ativo) FROM produtos"])
X('i', "Renomeie a **tabela** `cupons` (já criada) para `promocoes`.", "Rename the **table** `coupons` (already created) to `promotions`.", "ALTER TABLE cupons RENAME TO promocoes", verificar=["SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('cupons', 'promocoes')"], preparo="CREATE TABLE cupons (codigo TEXT PRIMARY KEY, desconto INTEGER)")
X('a', "Crie `enderecos` com `id` INTEGER PK, `cliente_id` INTEGER **com chave estrangeira** para `clientes(id)`, `rua` TEXT NOT NULL e `cep` TEXT.", "Create `addresses` with `id` INTEGER PK, `customer_id` INTEGER **with a foreign key** to `customers(id)`, `street` TEXT NOT NULL and `zip_code` TEXT.", "CREATE TABLE enderecos (id INTEGER PRIMARY KEY, cliente_id INTEGER REFERENCES clientes(id), rua TEXT NOT NULL, cep TEXT)")
X('a', "Crie `cupons` com `codigo` TEXT PK, `desconto` INTEGER **CHECK** entre 1 e 90 e `validade` DATE; depois insira o cupom `NATAL30` com 30 e validade `2024-12-31`.", "Create `coupons` with `code` TEXT PK, `discount` INTEGER **CHECK** between 1 and 90 and `valid_until` DATE; then insert coupon `NATAL30` with 30 and `2024-12-31`.", "CREATE TABLE cupons (codigo TEXT PRIMARY KEY, desconto INTEGER CHECK (desconto BETWEEN 1 AND 90), validade DATE); INSERT INTO cupons VALUES ('NATAL30', 30, '2024-12-31')")
X('a', "Renomeie a coluna `comissao` de `funcionarios` para `percentual` (`RENAME COLUMN`).", "Rename the `commission` column of `employees` to `percentage` (`RENAME COLUMN`).", "ALTER TABLE funcionarios RENAME COLUMN comissao TO percentual")
X('p', "Crie `log_precos` com `id` INTEGER PK AUTOINCREMENT, `produto_id` INTEGER NOT NULL com FK para `produtos(id)`, `preco_antigo` REAL, `preco_novo` REAL.", "Create `price_log` with `id` INTEGER PK AUTOINCREMENT, `product_id` INTEGER NOT NULL with a FK to `products(id)`, `old_price` REAL, `new_price` REAL.", "CREATE TABLE log_precos (id INTEGER PRIMARY KEY AUTOINCREMENT, produto_id INTEGER NOT NULL REFERENCES produtos(id), preco_antigo REAL, preco_novo REAL)")
X('p', "Crie a tabela `clientes_vip` copiando **estrutura e dados** dos clientes VIP (`CREATE TABLE ... AS SELECT`), só com `id`, `nome` e `cidade`.", "Create `vip_customers` copying **structure and data** of VIP customers (`CREATE TABLE ... AS SELECT`), with `id`, `name` and `city` only.", "CREATE TABLE clientes_vip AS SELECT id, nome, cidade FROM clientes WHERE vip = 1", verificar=["SELECT * FROM clientes_vip ORDER BY 1"])
X('p', "Remova a coluna `cupom` da tabela `pedidos` (`DROP COLUMN`).", "Remove the `coupon` column from `orders` (`DROP COLUMN`).", "ALTER TABLE pedidos DROP COLUMN cupom")

tema('indexview', '⌕', 'Índices e Views', 'Indexes and Views', 'Acelerar buscas e salvar consultas com nome.', 'Speed up searches and save named queries.', ['CREATE INDEX', 'CREATE VIEW'],
     'CREATE INDEX nome ON tabela(coluna). CREATE VIEW nome AS SELECT ...', 'CREATE INDEX name ON table(column). CREATE VIEW name AS SELECT ...')
X('b', "Crie o índice `idx_produtos_categoria` na coluna `categoria` de `produtos`.", "Create the index `idx_products_category` on the `category` column of `products`.", "CREATE INDEX idx_produtos_categoria ON produtos(categoria)")
X('b', "Crie a view `vw_clientes_sp` com `nome` e `cidade` dos clientes de `SP`.", "Create the view `vw_customers_sp` with `name` and `city` of customers from `SP`.", "CREATE VIEW vw_clientes_sp AS SELECT nome, cidade FROM clientes WHERE estado = 'SP'")
X('i', "Crie o índice `idx_pedidos_cliente` em `pedidos(cliente_id)` para acelerar os JOINs com clientes.", "Create the index `idx_orders_customer` on `orders(customer_id)` to speed up joins with customers.", "CREATE INDEX idx_pedidos_cliente ON pedidos(cliente_id)")
X('i', "Crie a view `vw_produtos_ativos` com `nome`, `categoria` e `preco` dos produtos **com estoque**.", "Create the view `vw_active_products` with `name`, `category` and `price` of products **in stock**.", "CREATE VIEW vw_produtos_ativos AS SELECT nome, categoria, preco FROM produtos WHERE estoque > 0")
X('a', "Crie um índice **único** `idx_clientes_email` em `clientes(email)` (`CREATE UNIQUE INDEX`).", "Create a **unique** index `idx_customers_email` on `customers(email)` (`CREATE UNIQUE INDEX`).", "CREATE UNIQUE INDEX idx_clientes_email ON clientes(email)", verificar=["SELECT COUNT(*) FROM pragma_index_list('clientes') WHERE \"unique\" = 1 AND name = 'idx_clientes_email'"])
X('a', "Crie a view `vw_vendas_categoria` com a categoria e o faturamento total (JOIN itens + produtos, GROUP BY).", "Create the view `vw_sales_by_category` with category and total revenue (JOIN items + products, GROUP BY).", "CREATE VIEW vw_vendas_categoria AS SELECT p.categoria, SUM(i.quantidade * i.preco_unit) AS faturamento FROM itens_pedido i JOIN produtos p ON p.id = i.produto_id GROUP BY p.categoria")
X('p', "Crie um índice **composto** `idx_itens_pedido_produto` em `itens_pedido(pedido_id, produto_id)`.", "Create a **composite** index `idx_order_items_product` on `order_items(order_id, product_id)`.", "CREATE INDEX idx_itens_pedido_produto ON itens_pedido(pedido_id, produto_id)", verificar=["SELECT COUNT(*) FROM pragma_index_info('idx_itens_pedido_produto')"])
X('p', "Crie a view `resumo_pedidos` com: id do pedido, nome do cliente, status e faturamento do pedido (LEFT JOIN nos itens, 0 se não tiver).", "Create the view `order_summary` with: order id, customer name, status and order revenue (LEFT JOIN items, 0 if none).", "CREATE VIEW resumo_pedidos AS SELECT pe.id, c.nome, pe.status, COALESCE(SUM(i.quantidade * i.preco_unit), 0) AS faturamento FROM pedidos pe JOIN clientes c ON c.id = pe.cliente_id LEFT JOIN itens_pedido i ON i.pedido_id = pe.id GROUP BY pe.id, c.nome, pe.status")
X('p', "Apague a view `vw_clientes_sp` (já criada) e o índice `idx_produtos_categoria` (já criado).", "Drop the view `vw_customers_sp` (already created) and the index `idx_products_category` (already created).", "DROP VIEW vw_clientes_sp; DROP INDEX idx_produtos_categoria;", verificar=["SELECT COUNT(*) FROM sqlite_master WHERE name IN ('vw_clientes_sp', 'idx_produtos_categoria')"], preparo="CREATE VIEW vw_clientes_sp AS SELECT nome, cidade FROM clientes WHERE estado = 'SP'; CREATE INDEX idx_produtos_categoria ON produtos(categoria)")

# ───────────────────────── Saída ─────────────────────────
NIVEIS = {'b': T('Básico', 'Basic'), 'i': T('Intermediário', 'Intermediate'), 'a': T('Avançado', 'Advanced'), 'p': T('Profissional', 'Professional')}
json.dump(banco, open(os.path.join(ROOT, 'banco.json'), 'w'), ensure_ascii=False, indent=1)
json.dump({"niveis": NIVEIS, "topicos": TOPICOS, "exercicios": EX}, open(os.path.join(ROOT, 'exercicios.json'), 'w'), ensure_ascii=False, indent=1)
from collections import Counter
print(f"{len(TOPICOS)} temas, {len(EX)} exercícios", dict(Counter(e['nivel'] for e in EX)))
