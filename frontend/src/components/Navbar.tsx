import { useUserStore } from '../store/userStore';
import { useUIStore } from '../store/uiStore';
import { Moon, Sun, Menu } from 'lucide-react';

export function Navbar() {
  const { user } = useUserStore();
  const { theme, setTheme, toggleSidebar } = useUIStore();

  const toggleTheme = () => {
    setTheme(theme === 'light' ? 'dark' : 'light');
  };

  return (
    <nav className="border-b bg-card sticky top-0 z-50">
      <div className="flex h-16 items-center px-4 gap-4">
        <button
          onClick={toggleSidebar}
          className="md:hidden p-2 hover:bg-accent rounded-md"
          aria-label="Toggle sidebar"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex-1">
          <h1 className="text-xl font-semibold">Meeting Notes</h1>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={toggleTheme}
            className="p-2 hover:bg-accent rounded-md"
            aria-label="Toggle theme"
          >
            {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
          </button>

          {user && (
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground">
                {user.email.charAt(0).toUpperCase()}
              </div>
              <span className="hidden md:block text-sm">{user.email}</span>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}

