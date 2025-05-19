import sys
import json
from datetime import datetime
from PyQt5.QtWidgets import (QApplication, QMainWindow, QWidget, QVBoxLayout, 
                           QHBoxLayout, QPushButton, QLineEdit, QTableWidget, 
                           QTableWidgetItem, QLabel, QHeaderView, QMessageBox,
                           QFrame, QDialog, QFormLayout, QDoubleSpinBox, QSpinBox,
                           QComboBox)
from PyQt5.QtCore import Qt
from PyQt5.QtGui import QIcon, QPalette, QColor, QFont

class AddProductDialog(QDialog):
    def __init__(self, parent=None):
        super().__init__(parent)
        self.setWindowTitle("Adicionar Novo Produto")
        self.setModal(True)
        self.setup_ui()

    def setup_ui(self):
        layout = QFormLayout(self)
        
        # Campos do formulário
        self.nome_input = QLineEdit()
        self.codigo_input = QLineEdit()
        self.categoria_input = QComboBox()
        self.categoria_input.addItems(["Camisetas", "Calças", "Vestidos", "Shorts", "Acessórios", "Outros"])
        self.quantidade_input = QSpinBox()
        self.quantidade_input.setRange(0, 9999)
        self.preco_input = QDoubleSpinBox()
        self.preco_input.setRange(0, 9999.99)
        self.preco_input.setPrefix("R$ ")
        self.preco_input.setDecimals(2)
        
        # Adicionar campos ao layout
        layout.addRow("Nome:", self.nome_input)
        layout.addRow("Código:", self.codigo_input)
        layout.addRow("Categoria:", self.categoria_input)
        layout.addRow("Quantidade:", self.quantidade_input)
        layout.addRow("Preço:", self.preco_input)
        
        # Botões
        buttons = QHBoxLayout()
        save_btn = QPushButton("Salvar")
        cancel_btn = QPushButton("Cancelar")
        
        save_btn.clicked.connect(self.accept)
        cancel_btn.clicked.connect(self.reject)
        
        buttons.addWidget(save_btn)
        buttons.addWidget(cancel_btn)
        layout.addRow("", buttons)

    def get_product_data(self):
        return {
            "nome": self.nome_input.text(),
            "codigo": self.codigo_input.text(),
            "categoria": self.categoria_input.currentText(),
            "quantidade": self.quantidade_input.value(),
            "preco": self.preco_input.value()
        }

class EstoqueApp(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("Gerenciador de Estoque")
        self.setMinimumSize(1200, 800)
        # Iniciar maximizado
        self.showMaximized()
        self.dark_mode = True
        
        # Carregar produtos do arquivo JSON
        try:
            with open('produtos.json', 'r', encoding='utf-8') as f:
                self.produtos = json.load(f)
        except FileNotFoundError:
            self.produtos = [
                {"id": 1, "nome": "Camiseta Básica", "codigo": "7891234567890", "quantidade": 50, "preco": 49.99, "categoria": "Camisetas"},
                {"id": 2, "nome": "Calça Jeans", "codigo": "7891234567891", "quantidade": 30, "preco": 159.99, "categoria": "Calças"},
                {"id": 3, "nome": "Vestido Casual", "codigo": "7891234567892", "quantidade": 20, "preco": 129.99, "categoria": "Vestidos"}
            ]
            self.salvar_produtos()
        
        self.init_ui()
        
    def init_ui(self):
        # Widget central
        central_widget = QWidget()
        self.setCentralWidget(central_widget)
        main_layout = QVBoxLayout(central_widget)
        main_layout.setContentsMargins(0, 0, 0, 0)  # Remove margens externas
        main_layout.setSpacing(0)  # Remove espaçamento
        
        # Container principal
        main_container = QFrame()
        main_container.setObjectName("mainContainer")
        main_container_layout = QVBoxLayout(main_container)
        main_container_layout.setContentsMargins(30, 30, 30, 30)
        main_container_layout.setSpacing(20)
        
        # Cabeçalho com título e botões
        header_layout = QHBoxLayout()
        
        title_label = QLabel("Sistema de Gerenciamento de Estoque")
        title_label.setFont(QFont("Segoe UI", 24, QFont.Bold))
        
        theme_btn = QPushButton()
        theme_btn.setFixedSize(45, 45)
        self.update_theme_button(theme_btn)
        theme_btn.clicked.connect(lambda: self.toggle_theme(theme_btn))
        
        header_layout.addWidget(title_label)
        header_layout.addStretch()
        header_layout.addWidget(theme_btn)
        main_container_layout.addLayout(header_layout)
        
        # Barra de pesquisa e botão adicionar
        search_layout = QHBoxLayout()
        
        self.search_input = QLineEdit()
        self.search_input.setPlaceholderText("Buscar produtos...")
        self.search_input.setMinimumHeight(45)
        self.search_input.textChanged.connect(self.filtrar_produtos)
        
        add_btn = QPushButton("+ Adicionar Produto")
        add_btn.setMinimumHeight(45)
        add_btn.clicked.connect(self.adicionar_produto)
        
        search_layout.addWidget(self.search_input)
        search_layout.addWidget(add_btn)
        main_container_layout.addLayout(search_layout)
        
        # Container da tabela
        table_container = QFrame()
        table_container.setObjectName("tableContainer")
        table_layout = QVBoxLayout(table_container)
        table_layout.setContentsMargins(0, 0, 0, 0)
        
        # Tabela de produtos
        self.table = QTableWidget()
        self.table.setColumnCount(7)
        self.table.setHorizontalHeaderLabels([
            "ID", "Código", "Nome", "Categoria", 
            "Quantidade", "Preço (R$)", "Ações"
        ])
        
        # Desabilitar a numeração das linhas
        self.table.verticalHeader().setVisible(False)
        
        # Configurar altura mínima das linhas
        self.table.verticalHeader().setDefaultSectionSize(50)  # Aumenta altura das linhas
        
        # Configurar larguras das colunas proporcionalmente
        self.table.horizontalHeader().setSectionResizeMode(0, QHeaderView.ResizeToContents)  # ID
        self.table.horizontalHeader().setSectionResizeMode(1, QHeaderView.ResizeToContents)  # Código
        self.table.horizontalHeader().setSectionResizeMode(2, QHeaderView.Stretch)          # Nome
        self.table.horizontalHeader().setSectionResizeMode(3, QHeaderView.ResizeToContents)  # Categoria
        self.table.horizontalHeader().setSectionResizeMode(4, QHeaderView.ResizeToContents)  # Quantidade
        self.table.horizontalHeader().setSectionResizeMode(5, QHeaderView.ResizeToContents)  # Preço
        self.table.horizontalHeader().setSectionResizeMode(6, QHeaderView.Fixed)           # Ações
        self.table.setColumnWidth(6, 120)  # Aumentada a largura da coluna de ações
        
        table_layout.addWidget(self.table)
        main_container_layout.addWidget(table_container)
        
        # Totais
        totals_container = QFrame()
        totals_container.setObjectName("totalsContainer")
        totals_layout = QHBoxLayout(totals_container)
        self.total_items_label = QLabel()
        self.total_value_label = QLabel()
        totals_layout.addStretch()
        totals_layout.addWidget(self.total_items_label)
        totals_layout.addWidget(self.total_value_label)
        main_container_layout.addWidget(totals_container)
        
        main_layout.addWidget(main_container)
        
        self.apply_theme()
        self.atualizar_tabela()

    def update_theme_button(self, button):
        if self.dark_mode:
            button.setText("☀️")
            button.setToolTip("Mudar para tema claro")
        else:
            button.setText("🌙")
            button.setToolTip("Mudar para tema escuro")

    def toggle_theme(self, button):
        self.dark_mode = not self.dark_mode
        self.update_theme_button(button)
        self.apply_theme()

    def apply_theme(self):
        if self.dark_mode:
            # Tema escuro
            style = """
                QMainWindow {
                    background-color: #121212;
                }
                QWidget {
                    color: white;
                }
                #mainContainer {
                    background-color: #1e1e1e;
                    border-radius: 0px;
                }
                #tableContainer {
                    background-color: #2d2d2d;
                    border-radius: 0px;
                }
                QTableWidget {
                    background-color: #2d2d2d;
                    gridline-color: #3d3d3d;
                    border: none;
                }
                QTableWidget::item {
                    padding: 8px;
                    border: none;
                }
                QHeaderView::section {
                    background-color: #2d2d2d;
                    color: white;
                    padding: 15px;
                    border: none;
                    font-weight: bold;
                }
                QPushButton {
                    background-color: #0d6efd;
                    color: white;
                    border: none;
                    padding: 8px 15px;
                    border-radius: 6px;
                    font-weight: bold;
                }
                QPushButton:hover {
                    background-color: #0b5ed7;
                }
                QPushButton#deleteButton {
                    background-color: rgba(220, 53, 69, 0.1);
                    color: #ff4d4d;
                    border: 1px solid #ff4d4d;
                    border-radius: 6px;
                    padding: 5px 10px;
                    font-size: 14px;
                    min-width: 80px;
                    max-width: 100px;
                }
                QPushButton#deleteButton:hover {
                    background-color: #ff4d4d;
                    color: white;
                }
                QLineEdit {
                    background-color: #2d2d2d;
                    color: white;
                    border: 1px solid #3d3d3d;
                    padding: 8px;
                    border-radius: 6px;
                }
                #totalsContainer {
                    background-color: #2d2d2d;
                    border-radius: 0px;
                    padding: 15px;
                }
                QLabel {
                    color: white;
                    font-size: 14px;
                }
            """
        else:
            # Tema claro
            style = """
                QMainWindow {
                    background-color: #ffffff;
                }
                QWidget {
                    color: #1a1a1a;
                }
                #mainContainer {
                    background-color: white;
                    border-radius: 0px;
                }
                #tableContainer {
                    background-color: #ffffff;
                    border-radius: 0px;
                }
                QTableWidget {
                    background-color: white;
                    gridline-color: #e5e7eb;
                    border: none;
                }
                QTableWidget::item {
                    padding: 8px;
                    border: none;
                }
                QHeaderView::section {
                    background-color: #f8f9fa;
                    color: #1a1a1a;
                    padding: 15px;
                    border: none;
                    font-weight: bold;
                }
                QPushButton {
                    background-color: #0d6efd;
                    color: white;
                    border: none;
                    padding: 8px 15px;
                    border-radius: 6px;
                    font-weight: bold;
                }
                QPushButton:hover {
                    background-color: #0b5ed7;
                }
                QPushButton#deleteButton {
                    background-color: white;
                    color: #dc3545;
                    border: 1px solid #dc3545;
                    border-radius: 6px;
                    padding: 5px 10px;
                    font-size: 14px;
                    min-width: 80px;
                    max-width: 100px;
                }
                QPushButton#deleteButton:hover {
                    background-color: #dc3545;
                    color: white;
                }
                QLineEdit {
                    background-color: white;
                    color: #1a1a1a;
                    border: 1px solid #ced4da;
                    padding: 8px;
                    border-radius: 6px;
                }
                #totalsContainer {
                    background-color: #f8f9fa;
                    border-radius: 0px;
                    padding: 15px;
                }
                QLabel {
                    color: #1a1a1a;
                    font-size: 14px;
                }
            """
        
        self.setStyleSheet(style)
        
    def atualizar_tabela(self, produtos=None):
        if produtos is None:
            produtos = self.produtos
            
        self.table.setRowCount(len(produtos))
        
        for row, produto in enumerate(produtos):
            # Configurar itens da tabela
            for col, value in enumerate([
                str(produto["id"]),
                produto["codigo"],
                produto["nome"],
                produto["categoria"],
                str(produto["quantidade"]),
                f"R$ {produto['preco']:.2f}"
            ]):
                item = QTableWidgetItem(value)
                item.setTextAlignment(Qt.AlignCenter)
                self.table.setItem(row, col, item)
            
            # Botão excluir
            delete_btn = QPushButton("Excluir")
            delete_btn.setObjectName("deleteButton")
            delete_btn.clicked.connect(lambda checked, p=produto: self.excluir_produto(p))
            delete_btn.setFixedWidth(90)  # Largura fixa para o botão
            
            # Centralizar o botão na célula
            delete_container = QWidget()
            delete_layout = QHBoxLayout(delete_container)
            delete_layout.addWidget(delete_btn)
            delete_layout.setAlignment(Qt.AlignCenter)
            delete_layout.setContentsMargins(0, 0, 0, 0)
            
            self.table.setCellWidget(row, 6, delete_container)
        
        # Atualizar totais
        total_items = sum(p["quantidade"] for p in produtos)
        total_value = sum(p["quantidade"] * p["preco"] for p in produtos)
        
        self.total_items_label.setText(f"Total de Itens: {total_items}  |  ")
        self.total_value_label.setText(f"Valor Total do Estoque: R$ {total_value:.2f}")
        
    def adicionar_produto(self):
        dialog = AddProductDialog(self)
        if dialog.exec_() == QDialog.Accepted:
            novo_id = max([p["id"] for p in self.produtos], default=0) + 1
            produto_data = dialog.get_product_data()
            produto_data["id"] = novo_id
            
            self.produtos.append(produto_data)
            self.salvar_produtos()
            self.atualizar_tabela()
        
    def excluir_produto(self, produto):
        reply = QMessageBox.question(
            self, 'Confirmar Exclusão',
            'Tem certeza que deseja excluir este produto?',
            QMessageBox.Yes | QMessageBox.No
        )
        
        if reply == QMessageBox.Yes:
            self.produtos.remove(produto)
            self.salvar_produtos()
            self.atualizar_tabela()
    
    def filtrar_produtos(self):
        texto = self.search_input.text().lower()
        produtos_filtrados = [
            p for p in self.produtos
            if texto in p["nome"].lower() or
               texto in p["categoria"].lower() or
               texto in p["codigo"]
        ]
        self.atualizar_tabela(produtos_filtrados)
    
    def salvar_produtos(self):
        with open('produtos.json', 'w', encoding='utf-8') as f:
            json.dump(self.produtos, f, ensure_ascii=False, indent=2)

if __name__ == '__main__':
    app = QApplication(sys.argv)
    window = EstoqueApp()
    sys.exit(app.exec_())