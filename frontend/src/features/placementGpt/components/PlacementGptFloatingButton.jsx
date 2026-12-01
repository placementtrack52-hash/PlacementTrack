import { Bot } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../../context/AuthContext'

const PlacementGptFloatingButton = () => {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  if (!isAuthenticated || location.pathname === '/placement-gpt') {
    return null
  }

  return (
    <button
      type="button"
      onClick={() => navigate('/placement-gpt')}
      aria-label="Open Placement GPT"
      title="Open Placement GPT"
      className="group fixed bottom-6 left-6 z-40 flex items-center gap-2.5 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 p-3.5 text-white shadow-xl shadow-blue-600/30 transition-all duration-300 hover:scale-105 hover:from-blue-700 hover:to-indigo-700 sm:px-4 sm:py-3"
    >
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15">
        <Bot className="h-5 w-5" />
      </span>
      <span className="hidden text-sm font-semibold tracking-tight sm:inline">
        Placement GPT
      </span>
    </button>
  )
}

export default PlacementGptFloatingButton
