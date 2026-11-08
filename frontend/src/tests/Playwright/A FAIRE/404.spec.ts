import { test, expect } from '../fixtures_Log_Back';
import { type Page } from '@playwright/test'
import { handleLogin } from '../helper_connect'
import { openDropDownMenu, findmenuItem, goToTerms } from '../helpers'

// Force l'exécution séquentielle des tests de ce fichier un par un
test.describe.configure({ mode: 'serial' });
