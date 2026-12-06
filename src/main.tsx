import {createRoot} from 'react-dom/client'
import {Accounts} from './app/Accounts'
import './components/app-shell.css'
import './components/status-dock.css'
import './style.css'

createRoot(document.getElementById('root')!).render(<Accounts/>)
