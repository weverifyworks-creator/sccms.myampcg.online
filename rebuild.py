import re

with open('old_admin.tsx', 'r') as f:
    code = f.read()

# 1. Add Imports
imports_to_add = """import JurisDraftApp from '../../jurisdraft/App';
import ProjectGrantWriter from '../../../components/ProjectGrantWriter';
import SamGovIntegration from '../components/SamGovIntegration';
import { ClientIntakeBatch } from '../components/ClientIntakeBatch';
"""
code = code.replace("import { useNavigate } from 'react-router-dom';", "import { useNavigate } from 'react-router-dom';\n" + imports_to_add)

code = code.replace("import { db, collection, getDocs, setDoc, updateDoc, deleteDoc, doc } from '../src/services/storage.ts';", "import { db, collection, getDocs, setDoc, updateDoc, deleteDoc, doc, onSnapshot, getDoc, writeBatch } from '../src/services/storage';")
code = code.replace("import { searchContactInfo } from '../services/searchService.ts';", "import { searchContactInfo } from '../services/searchService';")
code = code.replace("import { AircallWidget } from '../components/AircallWidget.tsx';", "import { AircallWidget } from '../components/AircallWidget';")

with open('src/weverify/pages/AdminDashboard.tsx', 'w') as f:
    f.write(code)
print("Saved base file.")
