import os

dir_path = r'c:\Projects\PM CC\app\api\settings'
os.makedirs(dir_path, exist_ok=True)
print(f'Directory created: {dir_path}')
print(f'Exists: {os.path.isdir(dir_path)}')
