import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  PackagePlus,
  Warehouse,
  Thermometer,
  PackageCheck,
  ShoppingCart,
  ClipboardCheck,
  Search,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Bell,
  User,
} from 'lucide-react';
import { useAppStore } from '@/store';

const navItems = [
  { path: '/', label: '仪表盘', icon: LayoutDashboard },
  { path: '/inbound', label: '入库管理', icon: PackagePlus },
  { path: '/inventory', label: '库存管理', icon: Warehouse },
  { path: '/inventory/cold-chain', label: '冷链监控', icon: Thermometer },
  { path: '/outbound', label: '出库管理', icon: PackageCheck },
  { path: '/procurement', label: '采购管理', icon: ShoppingCart },
  { path: '/stocktake', label: '盘点管理', icon: ClipboardCheck },
  { path: '/trace', label: '追溯查询', icon: Search },
  { path: '/analytics', label: '数据分析', icon: BarChart3 },
];

const pathTitleMap: Record<string, string> = {
  '/': '仪表盘',
  '/inbound': '入库管理',
  '/inventory': '库存管理',
  '/inventory/cold-chain': '冷链监控',
  '/outbound': '出库管理',
  '/procurement': '采购管理',
  '/stocktake': '盘点管理',
  '/trace': '追溯查询',
  '/analytics': '数据分析',
};

export default function Layout() {
  const { sidebarCollapsed, toggleSidebar } = useAppStore();
  const location = useLocation();

  const currentTitle = pathTitleMap[location.pathname] || '医用耗材管理';

  return (
    <div className="flex h-screen overflow-hidden">
      <aside
        className={`fixed top-0 left-0 h-full bg-primary-500 text-white transition-all duration-300 z-30 flex flex-col ${
          sidebarCollapsed ? 'w-16' : 'w-60'
        }`}
      >
        <div className="flex items-center h-16 px-4 border-b border-white/10 shrink-0">
          {!sidebarCollapsed && (
            <span className="text-lg font-bold tracking-wide whitespace-nowrap">
              医用耗材管理
            </span>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto py-2">
          {navItems.map(({ path, label, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end={path === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 mx-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-200 ${
                  isActive
                    ? 'bg-white/15 text-white'
                    : 'text-white/70 hover:bg-white/10 hover:text-white'
                } ${sidebarCollapsed ? 'justify-center' : ''}`
              }
            >
              <Icon size={20} className="shrink-0" />
              {!sidebarCollapsed && <span>{label}</span>}
            </NavLink>
          ))}
        </nav>

        <button
          onClick={toggleSidebar}
          className="flex items-center justify-center h-10 border-t border-white/10 text-white/60 hover:text-white hover:bg-white/10 transition-colors duration-200"
        >
          {sidebarCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </aside>

      <div
        className={`flex-1 flex flex-col transition-all duration-300 ${
          sidebarCollapsed ? 'ml-16' : 'ml-60'
        }`}
      >
        <header className="h-16 bg-white border-b border-gray-100 flex items-center justify-between px-6 shrink-0">
          <h1 className="text-lg font-semibold text-gray-800">{currentTitle}</h1>
          <div className="flex items-center gap-4">
            <button className="relative p-2 text-gray-400 hover:text-gray-600 transition-colors">
              <Bell size={20} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-danger-500 rounded-full" />
            </button>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
                <User size={16} className="text-primary-600" />
              </div>
              <span className="hidden sm:inline">管理员</span>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
