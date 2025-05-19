import PyInstaller.__main__
import sys
import os

if __name__ == '__main__':
    sys.setrecursionlimit(5000)
    PyInstaller.__main__.run([
        'main.py',
        '--name=GerenciadorEstoque',
        '--onefile',
        '--windowed',
        '--icon=icon.ico',
        '--add-data=produtos.json;.'
    ])