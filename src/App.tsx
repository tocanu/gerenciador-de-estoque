import React, { useState, useEffect } from 'react';
import { Moon, Sun, Search, Plus, Barcode, Save, Trash2 } from 'lucide-react';
import type { Product } from './types';

function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [products, setProducts] = useState<Product[]>(() => {
    const savedProducts = localStorage.getItem('products');
    return savedProducts ? JSON.parse(savedProducts) : [
      { id: 1, name: 'Camiseta Básica', barcode: '7891234567890', quantity: 50, price: 49.99, category: 'Camisetas' },
      { id: 2, name: 'Calça Jeans', barcode: '7891234567891', quantity: 30, price: 159.99, category: 'Calças' },
      { id: 3, name: 'Vestido Casual', barcode: '7891234567892', quantity: 20, price: 129.99, category: 'Vestidos' },
      { id: 4, name: 'Polo Masculina', barcode: '7891234567893', quantity: 40, price: 79.99, category: 'Camisetas' },
      { id: 5, name: 'Shorts Jeans', barcode: '7891234567894', quantity: 25, price: 99.99, category: 'Shorts' },
    ];
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.setAttribute('data-bs-theme', 'dark');
      document.body.style.backgroundColor = '#1a1a1a';
    } else {
      document.documentElement.setAttribute('data-bs-theme', 'light');
      document.body.style.backgroundColor = '#f8f9fa';
    }
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem('products', JSON.stringify(products));
  }, [products]);

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.barcode.includes(searchTerm)
  );

  const addProduct = () => {
    const newProduct: Product = {
      id: products.length + 1,
      name: 'Novo Produto',
      barcode: '',
      quantity: 0,
      price: 0,
      category: 'Outros'
    };
    setProducts([...products, newProduct]);
  };

  const deleteProduct = (id: number) => {
    if (confirm('Tem certeza que deseja excluir este produto?')) {
      setProducts(products.filter(product => product.id !== id));
    }
  };

  const formatCurrency = (value: number) => {
    return value.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    });
  };

  return (
    <div className={`min-vh-100 ${darkMode ? 'bg-dark' : 'bg-light'}`}>
      <nav className={`navbar navbar-expand-lg mb-4 ${darkMode ? 'bg-dark' : ''}`} style={{ backgroundColor: darkMode ? '#002a56' : '#004691' }}>
        <div className="container">
          <span className="navbar-brand text-white d-flex align-items-center">
            Gerenciador de Estoque
          </span>
          <button
            className="btn btn-outline-light"
            onClick={() => setDarkMode(!darkMode)}
            aria-label={darkMode ? 'Ativar modo claro' : 'Ativar modo escuro'}
          >
            {darkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </div>
      </nav>

      <div className="container py-4">
        <div className="row mb-4">
          <div className="col-md-6">
            <div className="input-group">
              <span className={`input-group-text ${darkMode ? 'bg-dark text-white border-secondary' : ''}`}>
                <Search size={20} />
              </span>
              <input
                type="text"
                className={`form-control ${darkMode ? 'bg-dark text-white border-secondary' : ''}`}
                placeholder="Buscar produtos por nome, categoria ou código de barras..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <div className="col-md-6 text-end">
            <button 
              className="btn btn-primary" 
              onClick={addProduct}
              style={{ 
                backgroundColor: darkMode ? '#002a56' : '#004691',
                borderColor: darkMode ? '#002a56' : '#004691'
              }}
            >
              <Plus size={20} className="me-2" />
              Adicionar Produto
            </button>
          </div>
        </div>

        <div className={`card shadow-sm ${darkMode ? 'bg-dark text-white border-secondary' : ''}`}>
          <div className="card-body">
            <div className="table-responsive">
              <table className={`table ${darkMode ? 'table-dark' : 'table-hover'}`}>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Código de Barras</th>
                    <th>Nome</th>
                    <th>Categoria</th>
                    <th>Quantidade</th>
                    <th>Preço</th>
                    <th>Valor Total</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map(product => (
                    <tr key={product.id}>
                      <td>{product.id}</td>
                      <td>
                        <div className="d-flex align-items-center">
                          <Barcode size={16} className="me-2" />
                          {product.barcode}
                        </div>
                      </td>
                      <td>{product.name}</td>
                      <td>{product.category}</td>
                      <td>{product.quantity}</td>
                      <td>{formatCurrency(product.price)}</td>
                      <td>{formatCurrency(product.quantity * product.price)}</td>
                      <td>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => deleteProduct(product.id)}
                          aria-label="Excluir produto"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 text-end">
              <p className={`mb-1 ${darkMode ? 'text-light' : 'text-muted'}`}>
                Total de Itens: {filteredProducts.reduce((acc, curr) => acc + curr.quantity, 0)}
              </p>
              <p className={darkMode ? 'text-light' : 'text-muted'}>
                Valor Total do Estoque: {formatCurrency(
                  filteredProducts.reduce((acc, curr) => acc + (curr.quantity * curr.price), 0)
                )}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;