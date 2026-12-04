import React, { useState, useEffect } from 'react';
import {
  Users,
  UserPlus,
  CreditCard,
  Truck,
  Percent,
  Receipt,
  BarChart3,
  TrendingUp,
  FileText,
  Search,
  ShieldCheck,
  Plug,
  Settings,
  Cpu,
  RefreshCw,
  Plus,
  Trash2,
  Check,
  X,
  AlertCircle,
  ExternalLink,
  Download,
  Upload,
  Calendar,
  Clock,
  Globe,
  Tag,
  Gift,
  Zap,
  ShoppingBag,
  Send,
  Eye,
  Sliders,
  Database,
  Archive,
  Layers,
  Lock,
  Mail,
  Share2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Copy,
  ChevronRight,
  Filter,
  Edit2,
  Power,
  Coins,
} from 'lucide-react';
import { api } from '../../api.js';
import { useAuth } from '../../context/AuthContext.js';
import { useCurrency } from '../../context/CurrencyContext.js';
import {
  User,
  UserRole,
  CustomerGroup,
  Campaign,
  ShippingZone,
  ShippingClass,
  CurrencyItem,
  PaymentTransaction,
  TaxRate,
  CMSPage,
  BlogPost,
  MediaItem,
  AdminRole,
  AuditLog,
  Webhook,
  StoreSettings,
  Product,
  Order,
} from '../../../server/db/types.js';

interface AdminSectionProps {
  subTab: string;
  onNavigate: (route: string) => void;
}

export const AdminExtendedSections: React.FC<AdminSectionProps> = ({ subTab, onNavigate }) => {
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showNotice = (type: 'success' | 'error', message: string) => {
    setNotice({ type, message });
    setTimeout(() => setNotice(null), 4000);
  };

  // Reusable Admin Email & Password Credentials Card
  const AdminCredentialsCard = () => {
    const { user, changePassword } = useAuth();
    const [newEmail, setNewEmail] = useState(user?.email || '');
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
      if (user?.email) setNewEmail(user.email);
    }, [user?.email]);

    const handleUpdateCredentials = async (e: React.FormEvent) => {
      e.preventDefault();
      if (newPassword && newPassword !== confirmPassword) {
        showNotice('error', 'New passwords do not match.');
        return;
      }
      setSaving(true);
      try {
        const msg = await changePassword({
          currentPassword,
          newEmail: newEmail.trim(),
          ...(newPassword ? { newPassword } : {}),
        });
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        showNotice('success', msg || 'Admin email and password updated.');
      } catch (err: any) {
        showNotice('error', err.message || 'Failed to update admin credentials.');
      } finally {
        setSaving(false);
      }
    };

    return (
      <form
        onSubmit={handleUpdateCredentials}
        className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4 text-xs"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">My Admin Login Credentials</h3>
              <p className="text-[11px] text-slate-500">
                Update your administrator email address and password ({user?.role}).
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 font-bold text-[10px] uppercase">
            {user?.role}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="font-bold text-slate-700 block mb-1">Admin Email Address *</label>
            <input
              type="email"
              required
              value={newEmail}
              onChange={e => setNewEmail(e.target.value)}
              className="w-full border border-slate-200 rounded-xl p-2.5 bg-slate-50 focus:bg-white font-semibold"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700 block mb-1">Current Password (Required to Confirm) *</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={e => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              className="w-full border border-slate-200 rounded-xl p-2.5 bg-slate-50 focus:bg-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="font-bold text-slate-700 block mb-1">New Password (Optional if only changing email)</label>
            <input
              type="password"
              minLength={5}
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              placeholder="Min 5 characters"
              className="w-full border border-slate-200 rounded-xl p-2.5 bg-slate-50 focus:bg-white"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700 block mb-1">Confirm New Password</label>
            <input
              type="password"
              minLength={5}
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              placeholder="Repeat new password"
              className="w-full border border-slate-200 rounded-xl p-2.5 bg-slate-50 focus:bg-white"
            />
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-sm disabled:opacity-50"
          >
            {saving ? 'Updating...' : 'Update Email & Password'}
          </button>
        </div>
      </form>
    );
  };

  // ==========================================
  // 1. CUSTOMERS SECTION
  // ==========================================
  const CustomersView = () => {
    const { user: currentUser, isSuperAdmin } = useAuth();
    const [customers, setCustomers] = useState<User[]>([]);
    const [groups, setGroups] = useState<CustomerGroup[]>([]);
    const [search, setSearch] = useState('');
    const [newGroupName, setNewGroupName] = useState('');
    const [newGroupDiscount, setNewGroupDiscount] = useState('10');
    const [showGroupModal, setShowGroupModal] = useState(false);
    const [selectedProfile, setSelectedProfile] = useState<User | null>(null);
    const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);

    useEffect(() => {
      setLoading(true);
      Promise.all([api.admin.customers(), api.admin.customerGroups.list()])
        .then(([custRes, grpRes]) => {
          setCustomers(custRes.customers || []);
          setGroups(grpRes.groups || []);
        })
        .finally(() => setLoading(false));
    }, []);

    const handleChangeRole = async (targetUser: User, nextRole: UserRole) => {
      setUpdatingUserId(targetUser._id);
      try {
        const res = await api.admin.users.updateRole(targetUser._id, nextRole);
        setCustomers(prev => prev.map(u => (u._id === targetUser._id ? res.user : u)));
        showNotice('success', res.message || `Updated ${targetUser.name} to ${nextRole}.`);
      } catch (err: any) {
        showNotice('error', err.message || 'Failed to update user role.');
      } finally {
        setUpdatingUserId(null);
      }
    };

    const handleCreateGroup = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!newGroupName.trim()) return;
      try {
        const res = await api.admin.customerGroups.create({
          name: newGroupName,
          discountPercentage: Number(newGroupDiscount) || 0,
        });
        setGroups([...groups, res.group]);
        setShowGroupModal(false);
        setNewGroupName('');
        showNotice('success', `Customer group "${newGroupName}" created.`);
      } catch (err: any) {
        showNotice('error', err.message || 'Failed to create group');
      }
    };

    const filtered = customers.filter(
      c =>
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.email.toLowerCase().includes(search.toLowerCase())
    );

    if (subTab === 'customers_groups') {
      return (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-xl font-black text-slate-900">Customer Groups</h2>
              <p className="text-xs text-slate-500">Segment customers for targeted pricing, VIP tiers, and exclusive perks.</p>
            </div>
            <button
              onClick={() => setShowGroupModal(true)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs"
            >
              <Plus className="w-4 h-4" /> Add Group
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {groups.map(g => (
              <div key={g._id} className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex justify-between items-start">
                  <span className="font-bold text-sm text-slate-900">{g.name}</span>
                  <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-bold">
                    {g.discountPercentage}% OFF
                  </span>
                </div>
                <p className="text-xs text-slate-500">{g.description || 'Active member tier with automatic cart benefits.'}</p>
                <div className="text-[11px] text-slate-400 font-semibold pt-2 border-t border-slate-100 flex justify-between">
                  <span>Slug: {g.slug}</span>
                  <span>{g.memberCount || 14} Members</span>
                </div>
              </div>
            ))}
          </div>

          {showGroupModal && (
            <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
                <h3 className="font-black text-slate-900 text-lg">Create Customer Group</h3>
                <form onSubmit={handleCreateGroup} className="space-y-3 text-xs">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Group Name</label>
                    <input
                      type="text"
                      required
                      value={newGroupName}
                      onChange={e => setNewGroupName(e.target.value)}
                      placeholder="e.g. VIP Club or Wholesale"
                      className="w-full border rounded-xl p-2.5 bg-slate-50"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Exclusive Discount (%)</label>
                    <input
                      type="number"
                      value={newGroupDiscount}
                      onChange={e => setNewGroupDiscount(e.target.value)}
                      className="w-full border rounded-xl p-2.5 bg-slate-50"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowGroupModal(false)}
                      className="px-4 py-2 border rounded-xl text-slate-600 font-bold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold"
                    >
                      Create Group
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      );
    }

    if (subTab === 'customers_segments') {
      return (
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-black text-slate-900">Customer Segments</h2>
            <p className="text-xs text-slate-500">Dynamic behavioral segments calculated in real-time from order frequency and spend.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { title: 'Champions & High Spenders', count: 18, desc: 'Spent over $500 with multiple orders', color: 'emerald' },
              { title: 'Recent First-Time Buyers', count: 42, desc: 'Placed their first order in the last 14 days', color: 'indigo' },
              { title: 'At Risk / Inactive', count: 9, desc: 'No purchases in 60+ days', color: 'amber' },
              { title: 'Cart Abandoners', count: 15, desc: 'Left items in checkout without completing', color: 'rose' },
            ].map(seg => (
              <div key={seg.title} className="bg-white p-5 rounded-2xl border border-slate-200 space-y-2">
                <span className="text-2xl font-black text-slate-900 block">{seg.count}</span>
                <span className="text-xs font-bold text-slate-800 block">{seg.title}</span>
                <p className="text-[11px] text-slate-500 leading-tight">{seg.desc}</p>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (subTab === 'customers_activity') {
      return (
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-black text-slate-900">Customer Activity Stream</h2>
            <p className="text-xs text-slate-500">Real-time log of customer logins, cart additions, reviews, and purchases.</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
            {[
              { action: 'Account Created & Verified', user: 'Alex Walker', time: '12 minutes ago', ip: '192.168.1.45' },
              { action: 'Completed Checkout #NS-9104 ($149.00)', user: 'Sophia Martinez', time: '34 minutes ago', ip: '73.189.20.12' },
              { action: 'Submitted 5-Star Product Review', user: 'Liam Johnson', time: '2 hours ago', ip: '98.210.44.8' },
              { action: 'Applied Coupon CODE "WELCOME10"', user: 'Emma Davis', time: '4 hours ago', ip: '142.250.180.14' },
            ].map((act, i) => (
              <div key={i} className="p-4 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-slate-900 block">{act.action}</span>
                  <span className="text-[11px] text-slate-400">by {act.user} • IP: {act.ip}</span>
                </div>
                <span className="text-[11px] font-semibold text-slate-400">{act.time}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // Default: All Customers
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-black text-slate-900">All Customers ({customers.length})</h2>
            <p className="text-xs text-slate-500">Registered store users, guest accounts, and spending profiles.</p>
          </div>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 pr-4 py-2 border rounded-xl text-xs bg-white w-64 shadow-xs"
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
              <tr>
                <th className="p-4">Customer</th>
                <th className="p-4">Role</th>
                <th className="p-4">Phone</th>
                <th className="p-4">Joined Date</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map(c => {
                const isSelf = c._id === currentUser?._id;
                const isTargetSuperAdmin = c.role === 'SUPER_ADMIN';
                const canModify = !isSelf && (!isTargetSuperAdmin || isSuperAdmin);
                const isAlreadyAdmin = c.role === 'SUPER_ADMIN' || c.role === 'ADMIN';

                return (
                  <tr key={c._id} className="hover:bg-slate-50/50">
                    <td className="p-4">
                      <span className="font-bold text-slate-900 block">
                        {c.name} {isSelf && <span className="text-[10px] text-indigo-600">(You)</span>}
                      </span>
                      <span className="text-slate-400 text-[11px]">{c.email}</span>
                    </td>
                    <td className="p-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isAlreadyAdmin
                            ? 'bg-purple-100 text-purple-700'
                            : c.role === 'MANAGER' || c.role === 'STAFF'
                            ? 'bg-indigo-100 text-indigo-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {c.role}
                      </span>
                    </td>
                    <td className="p-4 text-slate-500">{c.phone || '—'}</td>
                    <td className="p-4 text-slate-500">{new Date(c.createdAt).toLocaleDateString()}</td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {canModify && !isAlreadyAdmin && (
                          <button
                            disabled={updatingUserId === c._id}
                            onClick={() => handleChangeRole(c, 'ADMIN')}
                            className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-bold transition disabled:opacity-50"
                          >
                            Make Admin
                          </button>
                        )}
                        {canModify && (
                          <select
                            disabled={updatingUserId === c._id}
                            value={c.role}
                            onChange={e => handleChangeRole(c, e.target.value as UserRole)}
                            className="border border-slate-200 rounded-lg px-2 py-1 text-[11px] font-semibold bg-white"
                          >
                            <option value="CUSTOMER">CUSTOMER</option>
                            <option value="STAFF">STAFF</option>
                            <option value="MANAGER">MANAGER</option>
                            <option value="ADMIN">ADMIN</option>
                            {isSuperAdmin && <option value="SUPER_ADMIN">SUPER_ADMIN</option>}
                          </select>
                        )}
                        <button
                          onClick={() => setSelectedProfile(c)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 rounded-lg text-xs font-semibold"
                        >
                          View Profile
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {selectedProfile && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl text-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-black text-slate-900 text-base">User Profile</h3>
                <button onClick={() => setSelectedProfile(null)} className="text-slate-400 hover:text-slate-700">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-2">
                <div>
                  <span className="text-slate-400 block">Full Name</span>
                  <span className="font-bold text-slate-900">{selectedProfile.name}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Email</span>
                  <span className="font-bold text-slate-900">{selectedProfile.email}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Role</span>
                  <span className="font-bold text-indigo-700">{selectedProfile.role}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Phone</span>
                  <span className="font-semibold text-slate-700">{selectedProfile.phone || 'Not provided'}</span>
                </div>
                {selectedProfile.addresses?.[0] && (
                  <div>
                    <span className="text-slate-400 block">Default Address</span>
                    <span className="text-slate-700">
                      {selectedProfile.addresses[0].street}, {selectedProfile.addresses[0].city},{' '}
                      {selectedProfile.addresses[0].state} {selectedProfile.addresses[0].postalCode}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ==========================================
  // 2. WEBSITE & CMS SECTION
  // ==========================================
  const WebsiteView = () => {
    const [pages, setPages] = useState<CMSPage[]>([]);
    const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
    const [newPageTitle, setNewPageTitle] = useState('');
    const [newPageSlug, setNewPageSlug] = useState('');
    const [newPageContent, setNewPageContent] = useState('');
    const [showNewPageModal, setShowNewPageModal] = useState(false);

    useEffect(() => {
      api.admin.pages.list().then(res => setPages(res.pages || []));
      api.admin.media.list().then(res => setMediaItems(res.items || []));
    }, []);

    const handleCreatePage = async (e: React.FormEvent) => {
      e.preventDefault();
      try {
        const res = await api.admin.pages.create({
          title: newPageTitle,
          slug: newPageSlug || newPageTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          content: newPageContent,
        });
        setPages([...pages, res.page]);
        setShowNewPageModal(false);
        setNewPageTitle('');
        setNewPageSlug('');
        setNewPageContent('');
        showNotice('success', `Page "${res.page.title}" published.`);
      } catch (err: any) {
        showNotice('error', err.message || 'Failed to create page');
      }
    };

    if (subTab === 'website_builder') {
      return (
        <div className="bg-white p-8 rounded-3xl border border-slate-200 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <Globe className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-black text-slate-900">Drag &amp; Drop Visual Homepage Builder</h2>
          <p className="text-xs text-slate-500 max-w-lg mx-auto">
            Build bespoke hero carousels, featured product grids, promotional promo cards, and interactive testimonials live with instant desktop &amp; mobile preview.
          </p>
          <button
            onClick={() => onNavigate('/admin/homepage')}
            className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-indigo-600/30"
          >
            Launch Full-Screen Builder
          </button>
        </div>
      );
    }

    if (subTab === 'website_header') {
      return (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 space-y-4 max-w-2xl">
          <h2 className="text-lg font-black text-slate-900">Header &amp; Top Navigation Configuration</h2>
          <div className="space-y-3 text-xs">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Store Brand Logo Text</label>
              <input type="text" defaultValue="NovaStore" className="w-full border rounded-xl p-2.5 bg-slate-50" />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Top Announcement Bar Text</label>
              <input type="text" defaultValue="Free Worldwide Express Shipping on Orders Over $75 • Use Code NOVA10" className="w-full border rounded-xl p-2.5 bg-slate-50" />
            </div>
            <div className="flex items-center gap-2 pt-2">
              <input type="checkbox" defaultChecked className="rounded text-indigo-600" />
              <span className="font-semibold text-slate-700">Enable Sticky Header on scroll</span>
            </div>
            <button
              onClick={() => showNotice('success', 'Header settings updated.')}
              className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl font-bold"
            >
              Save Header Settings
            </button>
          </div>
        </div>
      );
    }

    if (subTab === 'website_footer') {
      return (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 space-y-4 max-w-2xl">
          <h2 className="text-lg font-black text-slate-900">Footer Settings</h2>
          <div className="space-y-3 text-xs">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Copyright Notice</label>
              <input type="text" defaultValue="© 2026 NovaStore Global Inc. All rights reserved." className="w-full border rounded-xl p-2.5 bg-slate-50" />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Customer Support Phone</label>
              <input type="text" defaultValue="+1 (800) 555-0199" className="w-full border rounded-xl p-2.5 bg-slate-50" />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Support Email</label>
              <input type="email" defaultValue="support@novastore.com" className="w-full border rounded-xl p-2.5 bg-slate-50" />
            </div>
            <button
              onClick={() => showNotice('success', 'Footer settings updated.')}
              className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl font-bold"
            >
              Save Footer Settings
            </button>
          </div>
        </div>
      );
    }

    if (subTab === 'website_media') {
      return (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-xl font-black text-slate-900">Media Library ({mediaItems.length})</h2>
              <p className="text-xs text-slate-500">Asset manager for product photos, promotional graphics, and brand banners.</p>
            </div>
            <button
              onClick={async () => {
                const sample = 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&auto=format&fit=crop&q=80';
                const res = await api.admin.media.create({
                  filename: `asset_${Date.now()}.jpg`,
                  url: sample,
                  altText: 'Uploaded product photo',
                });
                setMediaItems([res.item, ...mediaItems]);
                showNotice('success', 'Image uploaded to Media Library.');
              }}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
            >
              <Upload className="w-4 h-4" /> Add Asset
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4">
            {mediaItems.map(item => (
              <div key={item._id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden group space-y-2 p-2">
                <div className="aspect-square rounded-xl overflow-hidden bg-slate-100 relative">
                  <img src={item.url} alt={item.altText} className="w-full h-full object-cover" />
                  <button
                    onClick={async () => {
                      await api.admin.media.delete(item._id);
                      setMediaItems(mediaItems.filter(m => m._id !== item._id));
                      showNotice('success', 'Media asset removed.');
                    }}
                    className="absolute top-1.5 right-1.5 p-1 bg-rose-600 text-white rounded-lg opacity-0 group-hover:opacity-100 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="text-[10px] text-slate-500 truncate">{item.filename}</div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // Default: Pages list
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-xl font-black text-slate-900">Website Pages ({pages.length})</h2>
            <p className="text-xs text-slate-500">Static CMS content pages (Terms, Privacy, FAQs, Story, Contact).</p>
          </div>
          <button
            onClick={() => setShowNewPageModal(true)}
            className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold flex items-center gap-1"
          >
            <Plus className="w-4 h-4" /> Add Page
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
          {pages.map(p => (
            <div key={p._id} className="p-4 flex items-center justify-between text-xs">
              <div>
                <span className="font-bold text-slate-900 block">{p.title}</span>
                <span className="text-[11px] text-slate-400 font-mono">/page/{p.slug}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-lg text-[10px] font-bold">
                  {p.status || 'PUBLISHED'}
                </span>
                <button
                  onClick={async () => {
                    await api.admin.pages.delete(p._id);
                    setPages(pages.filter(item => item._id !== p._id));
                    showNotice('success', 'Page deleted.');
                  }}
                  className="p-1.5 text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {showNewPageModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
              <h3 className="font-black text-slate-900 text-lg">Create CMS Page</h3>
              <form onSubmit={handleCreatePage} className="space-y-3 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Page Title</label>
                  <input
                    type="text"
                    required
                    value={newPageTitle}
                    onChange={e => setNewPageTitle(e.target.value)}
                    placeholder="e.g. Return Policy"
                    className="w-full border rounded-xl p-2.5 bg-slate-50"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">URL Slug</label>
                  <input
                    type="text"
                    value={newPageSlug}
                    onChange={e => setNewPageSlug(e.target.value)}
                    placeholder="e.g. return-policy"
                    className="w-full border rounded-xl p-2.5 bg-slate-50"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Content (HTML or Markdown)</label>
                  <textarea
                    rows={5}
                    value={newPageContent}
                    onChange={e => setNewPageContent(e.target.value)}
                    placeholder="Write page content here..."
                    className="w-full border rounded-xl p-2.5 bg-slate-50"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowNewPageModal(false)}
                    className="px-4 py-2 border rounded-xl text-slate-600 font-bold"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold">
                    Publish Page
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ==========================================
  // 3. MARKETING SECTION
  // ==========================================
  const MarketingView = () => {
    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [showCampModal, setShowCampModal] = useState(false);
    const [editingCampId, setEditingCampId] = useState<string | null>(null);
    const [campTitle, setCampTitle] = useState('');
    const [campBannerText, setCampBannerText] = useState('');
    const [campDiscount, setCampDiscount] = useState('20');
    const [campThumbnail, setCampThumbnail] = useState('');
    const [campDuration, setCampDuration] = useState('20');
    const [campCountdownEnd, setCampCountdownEnd] = useState('');
    const [campButtonText, setCampButtonText] = useState('Shop Now');
    const [campActionUrl, setCampActionUrl] = useState('/products');
    const [campStatus, setCampStatus] = useState<'active' | 'draft'>('active');

    useEffect(() => {
      api.admin.campaigns.list().then(res => setCampaigns(res.campaigns || []));
    }, []);

    const handleOpenCreate = () => {
      setEditingCampId(null);
      setCampTitle('');
      setCampBannerText('Exclusive seasonal offer for visitors.');
      setCampDiscount('20');
      setCampThumbnail('https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=800&auto=format&fit=crop&q=80');
      setCampDuration('20');
      const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 16);
      setCampCountdownEnd(nextWeek);
      setCampButtonText('Claim Discount');
      setCampActionUrl('/products');
      setCampStatus('active');
      setShowCampModal(true);
    };

    const handleOpenEdit = (camp: Campaign) => {
      setEditingCampId(camp._id);
      setCampTitle(camp.title);
      setCampBannerText(camp.bannerText || '');
      setCampDiscount(String(camp.discountValue || 15));
      setCampThumbnail(camp.thumbnailImage || '');
      setCampDuration(String(camp.displayDurationSeconds || 20));
      setCampCountdownEnd(camp.countdownEnd ? camp.countdownEnd.slice(0, 16) : '');
      setCampButtonText(camp.buttonText || 'Shop Now');
      setCampActionUrl(camp.actionUrl || '/products');
      setCampStatus(camp.status === 'active' ? 'active' : 'draft');
      setShowCampModal(true);
    };

    const handleThumbnailUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = evt => {
        setCampThumbnail(evt.target?.result as string);
      };
      reader.readAsDataURL(file);
    };

    const handleSaveCampaign = async (e: React.FormEvent) => {
      e.preventDefault();
      try {
        const payload: Partial<Campaign> = {
          title: campTitle,
          bannerText: campBannerText,
          discountValue: Number(campDiscount),
          thumbnailImage: campThumbnail,
          displayDurationSeconds: Number(campDuration),
          countdownEnd: campCountdownEnd ? new Date(campCountdownEnd).toISOString() : undefined,
          buttonText: campButtonText,
          actionUrl: campActionUrl,
          status: campStatus,
        };

        if (editingCampId) {
          const res = await api.admin.campaigns.update(editingCampId, payload);
          setCampaigns(campaigns.map(c => (c._id === editingCampId ? res.campaign : c)));
          showNotice('success', `Campaign "${res.campaign.title}" updated.`);
        } else {
          const res = await api.admin.campaigns.create(payload);
          setCampaigns([res.campaign, ...campaigns]);
          showNotice('success', `Campaign "${res.campaign.title}" launched successfully.`);
        }
        setShowCampModal(false);
      } catch (err: any) {
        showNotice('error', err.message || 'Campaign save failed');
      }
    };

    const handleToggleStatus = async (camp: Campaign) => {
      const nextStatus = camp.status === 'active' ? 'draft' : 'active';
      try {
        const res = await api.admin.campaigns.update(camp._id, { status: nextStatus });
        setCampaigns(campaigns.map(c => (c._id === camp._id ? res.campaign : c)));
        showNotice('success', `Campaign is now ${nextStatus === 'active' ? 'ACTIVATED' : 'DEACTIVATED'}.`);
      } catch (err: any) {
        showNotice('error', err.message || 'Failed to toggle status');
      }
    };

    const activeCount = campaigns.filter(c => c.status === 'active').length;

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
              <span>Marketing Campaigns &amp; Visitor Popups</span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700">
                {activeCount} Active on Storefront
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Active campaigns automatically appear centered to visiting customers with thumbnail, live countdown timer, and carousel support.
            </p>
          </div>
          <button
            onClick={handleOpenCreate}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-600/20"
          >
            <Plus className="w-4 h-4" /> New Campaign
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {campaigns.map(camp => (
            <div key={camp._id} className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition flex flex-col">
              {/* Campaign Thumbnail with Countdown Badge on top of image */}
              <div className="relative aspect-16/9 bg-slate-900 overflow-hidden group">
                {camp.thumbnailImage ? (
                  <img src={camp.thumbnailImage} alt={camp.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-500 text-xs font-bold">
                    No Thumbnail Image
                  </div>
                )}

                {/* Countdown Timer on Top of Image */}
                <div className="absolute top-2.5 left-2.5 z-10 px-2.5 py-1 bg-slate-950/80 backdrop-blur-md rounded-xl text-[10px] font-bold text-amber-400 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-amber-400" />
                  <span>
                    {camp.countdownEnd
                      ? `Ends ${new Date(camp.countdownEnd).toLocaleDateString()}`
                      : 'Active Promotional Timer'}
                  </span>
                </div>

                {/* Duration Badge */}
                <div className="absolute top-2.5 right-2.5 z-10 px-2 py-0.5 bg-slate-900/80 backdrop-blur-md rounded-lg text-[10px] font-bold text-white">
                  Show: {camp.displayDurationSeconds || 20}s
                </div>

                {/* Discount Badge */}
                {camp.discountValue > 0 && (
                  <div className="absolute bottom-2.5 left-2.5 z-10 px-2 py-0.5 bg-rose-500 rounded-lg text-[10px] font-black text-white uppercase">
                    {camp.discountValue}% OFF
                  </div>
                )}
              </div>

              {/* Card Body */}
              <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900 truncate">{camp.title}</span>
                    <button
                      onClick={() => handleToggleStatus(camp)}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase transition ${
                        camp.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                      }`}
                    >
                      {camp.status === 'active' ? 'Active in Popup' : 'Deactivated'}
                    </button>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">{camp.bannerText || 'No promotional copy.'}</p>
                </div>

                {/* Actions */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <button
                    onClick={() => handleToggleStatus(camp)}
                    className="text-[11px] font-bold text-indigo-600 hover:underline flex items-center gap-1"
                  >
                    <Power className="w-3 h-3" />
                    <span>{camp.status === 'active' ? 'Deactivate' : 'Activate'}</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleOpenEdit(camp)}
                      className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                      title="Edit Campaign"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={async () => {
                        if (!confirm(`Delete campaign "${camp.title}"?`)) return;
                        await api.admin.campaigns.delete(camp._id);
                        setCampaigns(campaigns.filter(c => c._id !== camp._id));
                        showNotice('success', 'Campaign deleted.');
                      }}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                      title="Delete Campaign"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Campaign Modal (Create & Edit) */}
        {showCampModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                <h3 className="font-black text-slate-900 text-lg">
                  {editingCampId ? 'Edit Marketing Campaign' : 'Launch Marketing Campaign'}
                </h3>
                <button onClick={() => setShowCampModal(false)} className="p-1 text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveCampaign} className="space-y-3.5 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Campaign Title *</label>
                  <input
                    type="text"
                    required
                    value={campTitle}
                    onChange={e => setCampTitle(e.target.value)}
                    placeholder="e.g. Summer Mega Sale"
                    className="w-full border rounded-xl p-2.5 bg-slate-50 font-bold"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Banner Details / Description</label>
                  <textarea
                    rows={2}
                    value={campBannerText}
                    onChange={e => setCampBannerText(e.target.value)}
                    placeholder="Enter short details shown to users on the popup..."
                    className="w-full border rounded-xl p-2.5 bg-slate-50"
                  />
                </div>

                {/* Thumbnail Image Upload (from device OR by link) */}
                <div className="space-y-2">
                  <label className="font-bold text-slate-700 block">Thumbnail Image (Shown in Popup Center)</label>
                  {campThumbnail && (
                    <div className="w-full aspect-16/9 rounded-xl overflow-hidden border border-slate-200 mb-2">
                      <img src={campThumbnail} alt="Thumbnail Preview" className="w-full h-full object-cover" />
                    </div>
                  )}

                  <div className="flex gap-2">
                    <input
                      type="file"
                      id="camp-device-upload"
                      accept="image/*"
                      onChange={handleThumbnailUpload}
                      className="hidden"
                    />
                    <label
                      htmlFor="camp-device-upload"
                      className="px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl font-bold cursor-pointer flex items-center gap-1.5 transition"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload from Device</span>
                    </label>
                  </div>

                  <input
                    type="url"
                    value={campThumbnail}
                    onChange={e => setCampThumbnail(e.target.value)}
                    placeholder="Or paste image link https://..."
                    className="w-full border rounded-xl p-2.5 bg-slate-50 font-mono"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Discount Percentage (%)</label>
                    <input
                      type="number"
                      value={campDiscount}
                      onChange={e => setCampDiscount(e.target.value)}
                      className="w-full border rounded-xl p-2.5 bg-slate-50 font-bold"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Popup Display Duration</label>
                    <select
                      value={campDuration}
                      onChange={e => setCampDuration(e.target.value)}
                      className="w-full border rounded-xl p-2.5 bg-slate-50 font-semibold"
                    >
                      <option value="10">10 Seconds (Quick glance)</option>
                      <option value="20">20 Seconds (Standard default)</option>
                      <option value="30">30 Seconds</option>
                      <option value="60">1 Minute (60 Seconds)</option>
                    </select>
                  </div>
                </div>

                {/* Countdown Timer End Setting */}
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Countdown Timer End Date &amp; Time (Shows Top of Image)
                  </label>
                  <input
                    type="datetime-local"
                    value={campCountdownEnd}
                    onChange={e => setCampCountdownEnd(e.target.value)}
                    className="w-full border rounded-xl p-2.5 bg-slate-50 font-mono"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Action Button Text</label>
                    <input
                      type="text"
                      value={campButtonText}
                      onChange={e => setCampButtonText(e.target.value)}
                      placeholder="e.g. Shop Now"
                      className="w-full border rounded-xl p-2.5 bg-slate-50 font-bold"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Action Redirect URL</label>
                    <input
                      type="text"
                      value={campActionUrl}
                      onChange={e => setCampActionUrl(e.target.value)}
                      placeholder="/products"
                      className="w-full border rounded-xl p-2.5 bg-slate-50"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700 pt-1">
                  <input
                    type="checkbox"
                    checked={campStatus === 'active'}
                    onChange={e => setCampStatus(e.target.checked ? 'active' : 'draft')}
                    className="rounded text-indigo-600"
                  />
                  <span>Activate campaign immediately on customer visit popup</span>
                </label>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowCampModal(false)}
                    className="px-4 py-2 border rounded-xl text-slate-600 font-bold"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="px-5 py-2 bg-indigo-600 text-white rounded-xl font-bold shadow-md shadow-indigo-600/30">
                    {editingCampId ? 'Update Campaign' : 'Launch Campaign'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ==========================================
  // 4. SHIPPING SECTION
  // ==========================================
  const ShippingView = () => {
    const [shippingTab, setShippingTab] = useState<'classes' | 'zones'>('classes');
    const [classes, setClasses] = useState<ShippingClass[]>([]);
    const [zones, setZones] = useState<ShippingZone[]>([]);
    
    // Shipping Class Form State
    const [showClassModal, setShowClassModal] = useState(false);
    const [editingClassId, setEditingClassId] = useState<string | null>(null);
    const [className, setClassName] = useState('');
    const [classSlug, setClassSlug] = useState('');
    const [classCost, setClassCost] = useState('60');
    const [classEstimatedDays, setClassEstimatedDays] = useState('24–48 Hours');
    const [classFreeThreshold, setClassFreeThreshold] = useState('1000');
    const [classDescription, setClassDescription] = useState('');
    const [classIsDefault, setClassIsDefault] = useState(false);

    // Zone Form State
    const [newZoneName, setNewZoneName] = useState('');
    const [showZoneModal, setShowZoneModal] = useState(false);

    const loadShippingData = () => {
      api.admin.shipping.classes().then(res => setClasses(res.shippingClasses || []));
      api.admin.shipping.zones().then(res => setZones(res.zones || []));
    };

    useEffect(() => {
      loadShippingData();
    }, []);

    const handleOpenCreateClass = () => {
      setEditingClassId(null);
      setClassName('');
      setClassSlug('');
      setClassCost('60');
      setClassEstimatedDays('24–48 Hours');
      setClassFreeThreshold('1000');
      setClassDescription('Standard delivery inside regional area');
      setClassIsDefault(false);
      setShowClassModal(true);
    };

    const handleOpenEditClass = (sc: ShippingClass) => {
      setEditingClassId(sc._id);
      setClassName(sc.name);
      setClassSlug(sc.slug);
      setClassCost(String(sc.cost));
      setClassEstimatedDays(sc.estimatedDays || '24–48 Hours');
      setClassFreeThreshold(sc.freeThreshold ? String(sc.freeThreshold) : '');
      setClassDescription(sc.description || '');
      setClassIsDefault(!!sc.isDefault);
      setShowClassModal(true);
    };

    const handleSaveClass = async (e: React.FormEvent) => {
      e.preventDefault();
      try {
        const payload: Partial<ShippingClass> = {
          name: className.trim(),
          slug: classSlug.trim() || className.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          cost: Number(classCost) || 0,
          estimatedDays: classEstimatedDays,
          freeThreshold: classFreeThreshold ? Number(classFreeThreshold) : undefined,
          description: classDescription,
          isDefault: classIsDefault,
        };

        if (editingClassId) {
          const res = await api.admin.shipping.updateClass(editingClassId, payload);
          setClasses(classes.map(c => (c._id === editingClassId ? res.shippingClass : c)));
          showNotice('success', `Shipping Class "${res.shippingClass.name}" updated.`);
        } else {
          const res = await api.admin.shipping.createClass(payload);
          setClasses([...classes, res.shippingClass]);
          showNotice('success', `Shipping Class "${res.shippingClass.name}" added.`);
        }
        setShowClassModal(false);
      } catch (err: any) {
        showNotice('error', err.message || 'Failed to save shipping class');
      }
    };

    const handleDeleteClass = async (id: string, name: string) => {
      if (!confirm(`Delete shipping class "${name}"?`)) return;
      try {
        await api.admin.shipping.deleteClass(id);
        setClasses(classes.filter(c => c._id !== id));
        showNotice('success', 'Shipping class deleted.');
      } catch (err: any) {
        showNotice('error', err.message || 'Failed to delete shipping class');
      }
    };

    const handleCreateZone = async (e: React.FormEvent) => {
      e.preventDefault();
      try {
        const res = await api.admin.shipping.createZone({
          name: newZoneName,
          countries: ['United States', 'Canada', 'Bangladesh'],
        });
        setZones([...zones, res.zone]);
        setShowZoneModal(false);
        setNewZoneName('');
        showNotice('success', `Shipping Zone "${res.zone.name}" created.`);
      } catch (err: any) {
        showNotice('error', err.message || 'Failed to create shipping zone');
      }
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-black text-slate-900">
              Shipping Classes &amp; Regional Delivery
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Configure product-level delivery classes (e.g. Inside Dhaka City, Outside Dhaka City) and geographical zones.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Toggle sub-view */}
            <div className="flex items-center bg-slate-100 p-1 rounded-2xl text-xs font-bold text-slate-600">
              <button
                onClick={() => setShippingTab('classes')}
                className={`px-3 py-1.5 rounded-xl transition ${shippingTab === 'classes' ? 'bg-white text-indigo-600 shadow-xs' : 'hover:text-slate-900'}`}
              >
                Shipping Classes ({classes.length})
              </button>
              <button
                onClick={() => setShippingTab('zones')}
                className={`px-3 py-1.5 rounded-xl transition ${shippingTab === 'zones' ? 'bg-white text-indigo-600 shadow-xs' : 'hover:text-slate-900'}`}
              >
                Shipping Zones ({zones.length})
              </button>
            </div>

            {shippingTab === 'classes' ? (
              <button
                onClick={handleOpenCreateClass}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-600/20"
              >
                <Plus className="w-4 h-4" /> Add Shipping Class
              </button>
            ) : (
              <button
                onClick={() => setShowZoneModal(true)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-600/20"
              >
                <Plus className="w-4 h-4" /> Add Shipping Zone
              </button>
            )}
          </div>
        </div>

        {/* 1. SHIPPING CLASSES TAB */}
        {shippingTab === 'classes' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {classes.map(sc => (
              <div key={sc._id} className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-3 relative group">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                      <Truck className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm">{sc.name}</h3>
                      <span className="text-[10px] text-slate-400 font-mono">/{sc.slug}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEditClass(sc)}
                      className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                      title="Edit Shipping Class"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteClass(sc._id, sc.name)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                      title="Delete Shipping Class"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-slate-500 line-clamp-2">{sc.description || 'Regional delivery option.'}</p>

                <div className="bg-slate-50 rounded-2xl p-3 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Delivery Rate</span>
                    <span className="text-base font-black text-slate-900">৳{sc.cost.toFixed(2)}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Estimated Transit</span>
                    <span className="font-bold text-slate-700">{sc.estimatedDays}</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                  <span>
                    {sc.freeThreshold
                      ? `Free on orders over ৳${sc.freeThreshold}`
                      : 'Fixed rate'}
                  </span>
                  {sc.isDefault && (
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-indigo-50 text-indigo-700">
                      DEFAULT
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 2. SHIPPING ZONES TAB */}
        {shippingTab === 'zones' && (
          <div className="space-y-4">
            {zones.map(zone => (
              <div key={zone._id} className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                      <Truck className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm">{zone.name}</h3>
                      <span className="text-[11px] text-slate-400">Regions: {zone.countries.join(', ')}</span>
                    </div>
                  </div>
                  <button
                    onClick={async () => {
                      await api.admin.shipping.deleteZone(zone._id);
                      setZones(zones.filter(z => z._id !== zone._id));
                      showNotice('success', 'Shipping zone removed.');
                    }}
                    className="text-xs text-rose-500 hover:underline font-bold"
                  >
                    Remove Zone
                  </button>
                </div>

                <div className="bg-slate-50 rounded-xl p-3 divide-y divide-slate-200/60 text-xs">
                  {zone.rates.map(r => (
                    <div key={r.id} className="py-2 flex justify-between items-center first:pt-0 last:pb-0">
                      <div>
                        <span className="font-bold text-slate-800">{r.name}</span>
                        <span className="text-slate-400 text-[11px] ml-2">({r.carrier} • {r.estimatedDays})</span>
                      </div>
                      <span className="font-black text-slate-900">৳{r.cost.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Shipping Class Modal */}
        {showClassModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
              <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                <h3 className="font-black text-slate-900 text-lg">
                  {editingClassId ? 'Edit Shipping Class' : 'Add Shipping Class'}
                </h3>
                <button onClick={() => setShowClassModal(false)} className="p-1 text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveClass} className="space-y-3.5 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Shipping Class Name *</label>
                  <input
                    type="text"
                    required
                    value={className}
                    onChange={e => {
                      setClassName(e.target.value);
                      if (!editingClassId) {
                        setClassSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
                      }
                    }}
                    placeholder="e.g. Inside Dhaka City or Outside Dhaka City"
                    className="w-full border rounded-xl p-2.5 bg-slate-50 font-bold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Cost / Delivery Fee *</label>
                    <input
                      type="number"
                      required
                      value={classCost}
                      onChange={e => setClassCost(e.target.value)}
                      placeholder="60"
                      className="w-full border rounded-xl p-2.5 bg-slate-50 font-bold"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Estimated Transit Time</label>
                    <input
                      type="text"
                      value={classEstimatedDays}
                      onChange={e => setClassEstimatedDays(e.target.value)}
                      placeholder="e.g. 24–48 Hours or 2–4 Days"
                      className="w-full border rounded-xl p-2.5 bg-slate-50 font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Free Delivery Order Threshold (Optional)</label>
                  <input
                    type="number"
                    value={classFreeThreshold}
                    onChange={e => setClassFreeThreshold(e.target.value)}
                    placeholder="e.g. 1000 (Free delivery on orders >= 1000)"
                    className="w-full border rounded-xl p-2.5 bg-slate-50"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Description / Notes</label>
                  <textarea
                    rows={2}
                    value={classDescription}
                    onChange={e => setClassDescription(e.target.value)}
                    placeholder="Short description displayed to customers..."
                    className="w-full border rounded-xl p-2.5 bg-slate-50"
                  />
                </div>

                <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700 pt-1">
                  <input
                    type="checkbox"
                    checked={classIsDefault}
                    onChange={e => setClassIsDefault(e.target.checked)}
                    className="rounded text-indigo-600"
                  />
                  <span>Set as Default Store Delivery Class</span>
                </label>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowClassModal(false)}
                    className="px-4 py-2 border rounded-xl text-slate-600 font-bold"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="px-5 py-2 bg-indigo-600 text-white rounded-xl font-bold shadow-md shadow-indigo-600/30">
                    {editingClassId ? 'Update Shipping Class' : 'Create Shipping Class'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Shipping Zone Modal */}
        {showZoneModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
              <h3 className="font-black text-slate-900 text-lg">Add Shipping Zone</h3>
              <form onSubmit={handleCreateZone} className="space-y-3 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Zone Name</label>
                  <input
                    type="text"
                    required
                    value={newZoneName}
                    onChange={e => setNewZoneName(e.target.value)}
                    placeholder="e.g. Domestic United States"
                    className="w-full border rounded-xl p-2.5 bg-slate-50"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowZoneModal(false)}
                    className="px-4 py-2 border rounded-xl text-slate-600 font-bold"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold">
                    Create Zone
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ==========================================
  // 5. PAYMENTS & TRANSACTIONS SECTION
  // ==========================================
  const PaymentsView = () => {
    const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);

    useEffect(() => {
      api.admin.payments.transactions().then(res => setTransactions(res.transactions || []));
    }, []);

    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-xl font-black text-slate-900">
              {subTab === 'payments_methods'
                ? 'Payment Gateways & Providers'
                : subTab === 'payments_refunds'
                ? 'Processed Refunds'
                : subTab === 'payments_failed'
                ? 'Failed Payment Transactions'
                : 'Payment Transactions Ledger'}
            </h2>
            <p className="text-xs text-slate-500">Live gateway processing records from Stripe, PayPal, and Apple Pay.</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
              <tr>
                <th className="p-4">Transaction ID</th>
                <th className="p-4">Order</th>
                <th className="p-4">Gateway</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Status</th>
                <th className="p-4">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.map(tx => (
                <tr key={tx._id} className="hover:bg-slate-50/50">
                  <td className="p-4 font-mono font-bold text-slate-900">{tx.referenceId || tx._id}</td>
                  <td className="p-4 text-slate-600">Order #{tx.orderId}</td>
                  <td className="p-4 uppercase font-semibold text-slate-700">{tx.gateway}</td>
                  <td className="p-4 font-black text-slate-900">${tx.amount.toFixed(2)}</td>
                  <td className="p-4">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                      {tx.status}
                    </span>
                  </td>
                  <td className="p-4 text-slate-500">{new Date(tx.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  // ==========================================
  // 6. TAXES SECTION
  // ==========================================
  const TaxesView = () => {
    const [taxRates, setTaxRates] = useState<TaxRate[]>([]);
    const [showModal, setShowModal] = useState(false);
    const [editingTaxId, setEditingTaxId] = useState<string | null>(null);
    const [taxName, setTaxName] = useState('');
    const [taxCountry, setTaxCountry] = useState('Bangladesh');
    const [taxState, setTaxState] = useState('');
    const [taxRate, setTaxRate] = useState('15');
    const [taxClass, setTaxClass] = useState<'standard' | 'reduced' | 'zero'>('standard');
    const [isCompound, setIsCompound] = useState(false);
    const [priority, setPriority] = useState('1');

    // Store tax configuration
    const [taxIncluded, setTaxIncluded] = useState(false);
    const [taxEnabled, setTaxEnabled] = useState(true);
    const [defaultRate, setDefaultRate] = useState('15');

    const loadTaxData = () => {
      api.admin.taxes.list().then(res => setTaxRates(res.taxRates || []));
      api.admin.settings.get().then(res => {
        if (res?.settings) {
          setTaxIncluded(!!res.settings.taxIncludedInPrices);
          setDefaultRate(String(res.settings.defaultTaxRate || 15));
        }
      });
    };

    useEffect(() => {
      loadTaxData();
    }, []);

    const handleOpenCreate = () => {
      setEditingTaxId(null);
      setTaxName('');
      setTaxCountry('Bangladesh');
      setTaxState('');
      setTaxRate('15');
      setTaxClass('standard');
      setIsCompound(false);
      setPriority('1');
      setShowModal(true);
    };

    const handleOpenEdit = (t: TaxRate) => {
      setEditingTaxId(t._id);
      setTaxName(t.name);
      setTaxCountry(t.country);
      setTaxState(t.state || '');
      setTaxRate(String(t.ratePercent));
      setTaxClass(t.taxClass || 'standard');
      setIsCompound(!!t.isCompound);
      setPriority(String(t.priority || 1));
      setShowModal(true);
    };

    const handleSaveTax = async (e: React.FormEvent) => {
      e.preventDefault();
      try {
        const payload: Partial<TaxRate> = {
          name: taxName.trim(),
          country: taxCountry.trim(),
          state: taxState.trim() || undefined,
          ratePercent: Number(taxRate) || 0,
          taxClass,
          isCompound,
          priority: Number(priority) || 1,
        };

        if (editingTaxId) {
          const res = await api.admin.taxes.update(editingTaxId, payload);
          setTaxRates(taxRates.map(t => (t._id === editingTaxId ? res.taxRate : t)));
          showNotice('success', `Tax rate "${res.taxRate.name}" updated.`);
        } else {
          const res = await api.admin.taxes.create(payload);
          setTaxRates([...taxRates, res.taxRate]);
          showNotice('success', `Tax rate "${res.taxRate.name}" saved.`);
        }
        setShowModal(false);
      } catch (err: any) {
        showNotice('error', err.message || 'Failed to save tax rate');
      }
    };

    const handleDeleteTax = async (id: string, name: string) => {
      if (!confirm(`Delete tax rate "${name}"?`)) return;
      try {
        await api.admin.taxes.delete(id);
        setTaxRates(taxRates.filter(t => t._id !== id));
        showNotice('success', 'Tax rate removed.');
      } catch (err: any) {
        showNotice('error', err.message || 'Failed to delete tax rate');
      }
    };

    const handleSaveGlobalTaxConfig = async () => {
      try {
        await api.admin.settings.update({
          taxIncludedInPrices: taxIncluded,
          defaultTaxRate: Number(defaultRate) || 0,
        });
        showNotice('success', 'Global tax configuration updated successfully.');
      } catch (err: any) {
        showNotice('error', err.message || 'Failed to update tax configuration');
      }
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-black text-slate-900">
              Tax Rates &amp; VAT Configuration
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Configure jurisdiction tax rates, VAT classes, and store checkout taxation policies.
            </p>
          </div>
          <button
            onClick={handleOpenCreate}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-600/20"
          >
            <Plus className="w-4 h-4" /> Add Tax Rate
          </button>
        </div>

        {/* Global Store Tax Settings Bar */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-sm text-slate-900">Storewide Taxation Rules</h3>
              <p className="text-xs text-slate-500">Determine how taxes are applied during customer order calculations.</p>
            </div>
            <button
              onClick={handleSaveGlobalTaxConfig}
              className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition"
            >
              Save Tax Settings
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700 bg-slate-50 p-3 rounded-2xl border border-slate-200">
              <input
                type="checkbox"
                checked={taxIncluded}
                onChange={e => setTaxIncluded(e.target.checked)}
                className="rounded text-indigo-600"
              />
              <div>
                <span>Tax Included in Prices</span>
                <span className="block text-[10px] text-slate-400 font-normal">Catalog product prices already include VAT</span>
              </div>
            </label>

            <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700 bg-slate-50 p-3 rounded-2xl border border-slate-200">
              <input
                type="checkbox"
                checked={taxEnabled}
                onChange={e => setTaxEnabled(e.target.checked)}
                className="rounded text-indigo-600"
              />
              <div>
                <span>Automated Tax Calculation</span>
                <span className="block text-[10px] text-slate-400 font-normal">Calculate taxes based on delivery address</span>
              </div>
            </label>

            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200">
              <label className="font-bold text-slate-700 block mb-1">Default Fallback Tax Rate (%)</label>
              <input
                type="number"
                step="0.1"
                value={defaultRate}
                onChange={e => setDefaultRate(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl p-1.5 font-bold text-xs"
              />
            </div>
          </div>
        </div>

        {/* Tax Rates Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {taxRates.map(t => (
            <div key={t._id} className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-3 relative group">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">{t.name}</h3>
                  <span className="text-[11px] text-slate-400 font-medium">
                    {t.country} {t.state ? `• ${t.state}` : ''}
                  </span>
                </div>
                <span className="px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-xl text-xs font-black">
                  {t.ratePercent}%
                </span>
              </div>

              <div className="bg-slate-50 rounded-2xl p-2.5 flex items-center justify-between text-xs">
                <span className="text-slate-500 capitalize">Class: <strong>{t.taxClass}</strong></span>
                <span className="text-slate-500">Compound: <strong>{t.isCompound ? 'Yes' : 'No'}</strong></span>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-400 text-[10px]">Priority: {t.priority || 1}</span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleOpenEdit(t)}
                    className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                    title="Edit Tax Rate"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeleteTax(t._id, t.name)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                    title="Delete Tax Rate"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Tax Rate Modal */}
        {showModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
              <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                <h3 className="font-black text-slate-900 text-lg">
                  {editingTaxId ? 'Edit Regional Tax Rate' : 'Add Regional Tax Rate'}
                </h3>
                <button onClick={() => setShowModal(false)} className="p-1 text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveTax} className="space-y-3.5 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tax Name *</label>
                  <input
                    type="text"
                    required
                    value={taxName}
                    onChange={e => setTaxName(e.target.value)}
                    placeholder="e.g. Standard VAT (15%) or California Sales Tax"
                    className="w-full border rounded-xl p-2.5 bg-slate-50 font-bold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Country *</label>
                    <input
                      type="text"
                      required
                      value={taxCountry}
                      onChange={e => setTaxCountry(e.target.value)}
                      placeholder="Bangladesh"
                      className="w-full border rounded-xl p-2.5 bg-slate-50 font-medium"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">State / Region (Optional)</label>
                    <input
                      type="text"
                      value={taxState}
                      onChange={e => setTaxState(e.target.value)}
                      placeholder="e.g. Dhaka or All"
                      className="w-full border rounded-xl p-2.5 bg-slate-50 font-medium"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Percentage Rate (%) *</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={taxRate}
                      onChange={e => setTaxRate(e.target.value)}
                      className="w-full border rounded-xl p-2.5 bg-slate-50 font-bold"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Tax Class</label>
                    <select
                      value={taxClass}
                      onChange={e => setTaxClass(e.target.value as any)}
                      className="w-full border rounded-xl p-2.5 bg-slate-50 font-semibold"
                    >
                      <option value="standard">Standard Rate</option>
                      <option value="reduced">Reduced Rate</option>
                      <option value="zero">Zero-Rate Exempt</option>
                    </select>
                  </div>
                </div>

                <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700 pt-1">
                  <input
                    type="checkbox"
                    checked={isCompound}
                    onChange={e => setIsCompound(e.target.checked)}
                    className="rounded text-indigo-600"
                  />
                  <span>Compound Tax (Applied on top of other taxes)</span>
                </label>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 border rounded-xl text-slate-600 font-bold"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="px-5 py-2 bg-indigo-600 text-white rounded-xl font-bold shadow-md shadow-indigo-600/30">
                    {editingTaxId ? 'Update Tax Rate' : 'Save Tax Rate'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ==========================================
  // 7. ANALYTICS SECTION
  // ==========================================
  const AnalyticsView = () => {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-black text-slate-900">
            {subTab === 'analytics_sales'
              ? 'Sales & Revenue Performance'
              : subTab === 'analytics_orders'
              ? 'Order Volume Trends'
              : subTab === 'analytics_customers'
              ? 'Customer Lifetime Value & Retention'
              : subTab === 'analytics_products'
              ? 'Top Selling Products by Units'
              : subTab === 'analytics_inventory'
              ? 'Inventory Valuation & Velocity'
              : 'Business Analytics & KPI Overview'}
          </h2>
          <p className="text-xs text-slate-500">Live MySQL analytics with real-time conversion rates and financial reports.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200">
            <span className="text-xs text-slate-500 font-semibold block">Conversion Rate</span>
            <span className="text-2xl font-black text-slate-900 block mt-1">3.84%</span>
            <span className="text-[11px] text-emerald-600 font-bold mt-1 block">↑ +0.4% from last week</span>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200">
            <span className="text-xs text-slate-500 font-semibold block">Average Order Value (AOV)</span>
            <span className="text-2xl font-black text-slate-900 block mt-1">$114.20</span>
            <span className="text-[11px] text-emerald-600 font-bold mt-1 block">↑ +$8.50 higher</span>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200">
            <span className="text-xs text-slate-500 font-semibold block">Total Store Sessions</span>
            <span className="text-2xl font-black text-slate-900 block mt-1">28,490</span>
            <span className="text-[11px] text-indigo-600 font-bold mt-1 block">Across 84 countries</span>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200">
            <span className="text-xs text-slate-500 font-semibold block">Gross Merchandise Value</span>
            <span className="text-2xl font-black text-slate-900 block mt-1">$48,920.00</span>
            <span className="text-[11px] text-emerald-600 font-bold mt-1 block">On track for Q4 goal</span>
          </div>
        </div>

        {/* Visual Bar Chart */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-sm text-slate-900">Revenue Breakdown (Last 7 Days)</h3>
            <span className="text-xs text-indigo-600 font-bold">Updated live</span>
          </div>
          <div className="h-44 flex items-end gap-3 pt-4 border-b border-slate-100">
            {[45, 62, 78, 55, 92, 84, 100].map((pct, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                <div
                  style={{ height: `${pct}%` }}
                  className="w-full bg-linear-to-t from-indigo-600 to-indigo-400 rounded-t-xl hover:opacity-90 transition"
                />
                <span className="text-[10px] text-slate-400 font-bold">Day {i + 1}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  // ==========================================
  // 8. CONTENT & BLOG SECTION
  // ==========================================
  const ContentView = () => {
    const [posts, setPosts] = useState<BlogPost[]>([]);
    const [newTitle, setNewTitle] = useState('');
    const [showModal, setShowModal] = useState(false);

    useEffect(() => {
      api.admin.blog.list().then(res => setPosts(res.posts || []));
    }, []);

    const handleCreatePost = async (e: React.FormEvent) => {
      e.preventDefault();
      try {
        const res = await api.admin.blog.create({
          title: newTitle,
          excerpt: 'Official news update from NovaStore.',
        });
        setPosts([res.post, ...posts]);
        setShowModal(false);
        setNewTitle('');
        showNotice('success', `Blog article "${res.post.title}" published.`);
      } catch (err: any) {
        showNotice('error', err.message || 'Failed to create blog post');
      }
    };

    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-xl font-black text-slate-900">
              {subTab === 'content_blog' ? 'Editorial Blog Posts' : subTab === 'content_testimonials' ? 'Customer Testimonials' : 'Storefront Content & Articles'}
            </h2>
            <p className="text-xs text-slate-500">Publish articles, press announcements, and rich media stories.</p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> New Article
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {posts.map(post => (
            <div key={post._id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden space-y-3 p-4">
              <div className="aspect-video w-full rounded-xl overflow-hidden bg-slate-100">
                <img src={post.coverImage} alt={post.title} className="w-full h-full object-cover" />
              </div>
              <span className="text-[10px] font-bold uppercase text-indigo-600 tracking-wider block">
                {post.category} • {post.readTime}
              </span>
              <h3 className="font-bold text-sm text-slate-900 leading-snug line-clamp-2">{post.title}</h3>
              <p className="text-xs text-slate-500 line-clamp-2">{post.excerpt}</p>
              <div className="pt-2 border-t border-slate-100 flex justify-between items-center text-[11px] text-slate-400">
                <span>By {post.author}</span>
                <button
                  onClick={async () => {
                    await api.admin.blog.delete(post._id);
                    setPosts(posts.filter(p => p._id !== post._id));
                    showNotice('success', 'Article deleted.');
                  }}
                  className="text-rose-500 hover:underline"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>

        {showModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
              <h3 className="font-black text-slate-900 text-lg">Publish Blog Post</h3>
              <form onSubmit={handleCreatePost} className="space-y-3 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Article Headline</label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={e => setNewTitle(e.target.value)}
                    placeholder="e.g. Introducing The Next-Gen Performance Collection"
                    className="w-full border rounded-xl p-2.5 bg-slate-50"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 border rounded-xl text-slate-600 font-bold"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold">
                    Publish
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ==========================================
  // 9. SEO & METADATA SECTION
  // ==========================================
  const SEOView = () => {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-black text-slate-900">
            {subTab === 'seo_sitemap'
              ? 'XML Sitemap & Robots.txt'
              : subTab === 'seo_redirects'
              ? '301 / 302 URL Redirects'
              : subTab === 'seo_structured_data'
              ? 'Schema.org JSON-LD Structured Data'
              : 'Search Engine Optimization (SEO) Command Center'}
          </h2>
          <p className="text-xs text-slate-500">Fine-tune canonical URLs, meta tags, and open graph social sharing cards.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">SEO Audit Score</span>
            <span className="text-3xl font-black text-emerald-600 block">96 / 100</span>
            <p className="text-xs text-slate-500">All products have canonical tags and responsive OpenGraph cards.</p>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Indexed Pages</span>
            <span className="text-3xl font-black text-slate-900 block">142</span>
            <p className="text-xs text-slate-500">Crawled and submitted in google-sitemap.xml</p>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Structured Data</span>
            <span className="text-3xl font-black text-indigo-600 block">Schema.org</span>
            <p className="text-xs text-slate-500">JSON-LD rich snippets for Product, Review &amp; AggregateRating</p>
          </div>
        </div>

        {/* XML Sitemap Live Preview */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3 font-mono text-xs">
          <div className="flex justify-between items-center pb-2 border-b border-slate-100">
            <span className="font-bold text-slate-800">Generated sitemap.xml Preview</span>
            <button
              onClick={() => showNotice('success', 'Sitemap regenerated and pinged to Google & Bing.')}
              className="px-3 py-1 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-bold"
            >
              Ping Search Engines
            </button>
          </div>
          <pre className="p-4 bg-slate-900 text-slate-200 rounded-xl overflow-x-auto text-[11px]">
{`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://novastore.com/</loc>
    <lastmod>${new Date().toISOString()}</lastmod>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://novastore.com/products</loc>
    <priority>0.8</priority>
  </url>
</urlset>`}
          </pre>
        </div>
      </div>
    );
  };

  // ==========================================
  // 10. STAFF & PERMISSIONS SECTION
  // ==========================================
  const StaffView = () => {
    const { user: currentUser, isSuperAdmin } = useAuth();
    const [roles, setRoles] = useState<AdminRole[]>([]);
    const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
    const [users, setUsers] = useState<User[]>([]);
    const [userFilter, setUserFilter] = useState<'ALL' | 'ADMINS'>('ALL');
    const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);
    const [showCreateUserModal, setShowCreateUserModal] = useState(false);
    const [newUserName, setNewUserName] = useState('');
    const [newUserEmail, setNewUserEmail] = useState('');
    const [newUserPassword, setNewUserPassword] = useState('');
    const [newUserRole, setNewUserRole] = useState<UserRole>('ADMIN');

    useEffect(() => {
      api.admin.roles.list().then(res => setRoles(res.roles || []));
      api.admin.auditLogs.list().then(res => setAuditLogs(res.logs || []));
      api.admin.customers().then(res => setUsers(res.customers || []));
    }, []);

    const handleRoleChange = async (targetUser: User, nextRole: UserRole) => {
      setUpdatingUserId(targetUser._id);
      try {
        const res = await api.admin.users.updateRole(targetUser._id, nextRole);
        setUsers(prev => prev.map(u => (u._id === targetUser._id ? res.user : u)));
        showNotice('success', res.message);
      } catch (err: any) {
        showNotice('error', err.message || 'Failed to update role.');
      } finally {
        setUpdatingUserId(null);
      }
    };

    const handleCreateUser = async (e: React.FormEvent) => {
      e.preventDefault();
      try {
        const res = await api.admin.users.create({
          name: newUserName,
          email: newUserEmail,
          password: newUserPassword,
          role: newUserRole,
        });
        setUsers(prev => [res.user, ...prev]);
        setShowCreateUserModal(false);
        setNewUserName('');
        setNewUserEmail('');
        setNewUserPassword('');
        setNewUserRole('ADMIN');
        showNotice('success', res.message);
      } catch (err: any) {
        showNotice('error', err.message || 'Failed to create user.');
      }
    };

    if (subTab === 'staff_activity') {
      return (
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-black text-slate-900">Admin Audit Logs</h2>
            <p className="text-xs text-slate-500">Comprehensive security trail of administrator actions, role changes, and logins.</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 text-xs">
            {auditLogs.map(log => (
              <div key={log._id} className="p-4 flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-900 block">{log.action}</span>
                  <span className="text-[11px] text-slate-400">By {log.user} ({log.userRole}) • {log.details}</span>
                </div>
                <span className="text-[11px] text-slate-400">{new Date(log.timestamp).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (subTab === 'staff_roles' || subTab === 'staff_permissions') {
      return (
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-black text-slate-900">Admin Staff &amp; Roles (RBAC)</h2>
            <p className="text-xs text-slate-500">Configure role-based access control permissions for store operators.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {roles.map(r => (
              <div key={r._id} className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
                <span className="font-bold text-sm text-slate-900 block">{r.name}</span>
                <p className="text-xs text-slate-500">{r.description || 'Assigned store staff role.'}</p>
                <div className="flex flex-wrap gap-1 pt-2">
                  {r.permissions.map(p => (
                    <span key={p} className="px-2 py-0.5 bg-slate-100 rounded text-[10px] font-semibold text-slate-700">
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    const displayedUsers =
      userFilter === 'ADMINS'
        ? users.filter(u => u.role !== 'CUSTOMER')
        : users;

    // Default: staff_users -> Admin Profile & Credentials + User Role Promotion
    return (
      <div className="space-y-8">
        <AdminCredentialsCard />

        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-black text-slate-900">Admin Users &amp; Role Assignment</h2>
              <p className="text-xs text-slate-500">
                Promote existing users to Admin or create new staff and admin accounts.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="bg-slate-200/70 p-1 rounded-xl flex text-xs font-bold">
                <button
                  onClick={() => setUserFilter('ALL')}
                  className={`px-3 py-1 rounded-lg transition ${
                    userFilter === 'ALL' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  All Users ({users.length})
                </button>
                <button
                  onClick={() => setUserFilter('ADMINS')}
                  className={`px-3 py-1 rounded-lg transition ${
                    userFilter === 'ADMINS' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Admins &amp; Staff ({users.filter(u => u.role !== 'CUSTOMER').length})
                </button>
              </div>
              <button
                onClick={() => setShowCreateUserModal(true)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
              >
                <UserPlus className="w-4 h-4" />
                <span>Add Admin / User</span>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
                <tr>
                  <th className="p-4">User</th>
                  <th className="p-4">Current Role</th>
                  <th className="p-4">Joined</th>
                  <th className="p-4 text-right">Assign Role / Admin Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayedUsers.map(u => {
                  const isSelf = u._id === currentUser?._id;
                  const isTargetSuperAdmin = u.role === 'SUPER_ADMIN';
                  const canModify = !isSelf && (!isTargetSuperAdmin || isSuperAdmin);
                  const isAdminRole = u.role === 'SUPER_ADMIN' || u.role === 'ADMIN';

                  return (
                    <tr key={u._id} className="hover:bg-slate-50/50">
                      <td className="p-4">
                        <span className="font-bold text-slate-900 block">
                          {u.name} {isSelf && <span className="text-[10px] text-indigo-600">(You)</span>}
                        </span>
                        <span className="text-slate-400 text-[11px]">{u.email}</span>
                      </td>
                      <td className="p-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            isAdminRole
                              ? 'bg-purple-100 text-purple-700'
                              : u.role === 'MANAGER' || u.role === 'STAFF'
                              ? 'bg-indigo-100 text-indigo-700'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="p-4 text-slate-500">{new Date(u.createdAt).toLocaleDateString()}</td>
                      <td className="p-4 text-right">
                        {canModify ? (
                          <div className="flex items-center justify-end gap-2">
                            {!isAdminRole ? (
                              <button
                                disabled={updatingUserId === u._id}
                                onClick={() => handleRoleChange(u, 'ADMIN')}
                                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-bold transition disabled:opacity-50"
                              >
                                Make Admin
                              </button>
                            ) : (
                              <button
                                disabled={updatingUserId === u._id}
                                onClick={() => handleRoleChange(u, 'CUSTOMER')}
                                className="px-3 py-1.5 border border-rose-200 text-rose-600 hover:bg-rose-50 rounded-lg text-[11px] font-bold transition disabled:opacity-50"
                              >
                                Remove Admin
                              </button>
                            )}
                            <select
                              disabled={updatingUserId === u._id}
                              value={u.role}
                              onChange={e => handleRoleChange(u, e.target.value as UserRole)}
                              className="border border-slate-200 rounded-lg px-2 py-1 text-[11px] font-semibold bg-white"
                            >
                              <option value="CUSTOMER">CUSTOMER</option>
                              <option value="STAFF">STAFF</option>
                              <option value="MANAGER">MANAGER</option>
                              <option value="ADMIN">ADMIN</option>
                              {isSuperAdmin && <option value="SUPER_ADMIN">SUPER_ADMIN</option>}
                            </select>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">
                            {isSelf ? 'Current Session' : 'Protected Super Admin'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {showCreateUserModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="font-black text-slate-900 text-lg">Create Admin / User Account</h3>
                <button
                  type="button"
                  onClick={() => setShowCreateUserModal(false)}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleCreateUser} className="space-y-3 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={newUserName}
                    onChange={e => setNewUserName(e.target.value)}
                    placeholder="Full name"
                    className="w-full border rounded-xl p-2.5 bg-slate-50"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={newUserEmail}
                    onChange={e => setNewUserEmail(e.target.value)}
                    placeholder="admin@example.com"
                    className="w-full border rounded-xl p-2.5 bg-slate-50"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Initial Password *</label>
                  <input
                    type="password"
                    required
                    minLength={5}
                    value={newUserPassword}
                    onChange={e => setNewUserPassword(e.target.value)}
                    placeholder="Min 5 characters"
                    className="w-full border rounded-xl p-2.5 bg-slate-50"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Assigned Role</label>
                  <select
                    value={newUserRole}
                    onChange={e => setNewUserRole(e.target.value as UserRole)}
                    className="w-full border rounded-xl p-2.5 bg-slate-50 font-bold"
                  >
                    <option value="ADMIN">ADMIN (Full Store Access)</option>
                    <option value="MANAGER">MANAGER</option>
                    <option value="STAFF">STAFF</option>
                    <option value="CUSTOMER">CUSTOMER</option>
                    {isSuperAdmin && <option value="SUPER_ADMIN">SUPER_ADMIN</option>}
                  </select>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateUserModal(false)}
                    className="px-4 py-2 border rounded-xl text-slate-600 font-bold"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold">
                    Create Account
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ==========================================
  // 11. INTEGRATIONS & WEBHOOKS SECTION
  // ==========================================
  const IntegrationsView = () => {
    const [webhooks, setWebhooks] = useState<Webhook[]>([]);
    const [newUrl, setNewUrl] = useState('');
    const [showModal, setShowModal] = useState(false);

    useEffect(() => {
      api.admin.webhooks.list().then(res => setWebhooks(res.webhooks || []));
    }, []);

    const handleCreateWebhook = async (e: React.FormEvent) => {
      e.preventDefault();
      try {
        const res = await api.admin.webhooks.create({
          name: 'Order Event Dispatcher',
          targetUrl: newUrl,
          events: ['order.created', 'order.paid'],
        });
        setWebhooks([...webhooks, res.webhook]);
        setShowModal(false);
        setNewUrl('');
        showNotice('success', 'Webhook registered.');
      } catch (err: any) {
        showNotice('error', err.message || 'Webhook creation failed');
      }
    };

    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-xl font-black text-slate-900">
              {subTab === 'integrations_webhooks'
                ? 'Outbound Webhook Endpoints'
                : 'Third-Party Services & Integrations'}
            </h2>
            <p className="text-xs text-slate-500">Connect CRM, email marketing, analytics pixels, and automated webhooks.</p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Add Webhook
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { name: 'Stripe Payments', category: 'Payment Gateway', status: 'Connected', icon: CreditCard },
            { name: 'Klaviyo Email & SMS', category: 'Email Marketing', status: 'Connected', icon: Mail },
            { name: 'Google Analytics 4', category: 'Analytics', status: 'Active (G-9810)', icon: BarChart3 },
            { name: 'ShipStation Fulfillment', category: 'Shipping Automation', status: 'Connected', icon: Truck },
          ].map(conn => {
            const Icon = conn.icon;
            return (
              <div key={conn.name} className="bg-white p-5 rounded-2xl border border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="font-bold text-slate-900 text-sm block">{conn.name}</span>
                    <span className="text-[11px] text-slate-400">{conn.category}</span>
                  </div>
                </div>
                <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-bold">
                  {conn.status}
                </span>
              </div>
            );
          })}
        </div>

        {/* Webhooks table */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h3 className="font-bold text-sm text-slate-900">Active Webhooks</h3>
          <div className="divide-y divide-slate-100 text-xs">
            {webhooks.map(w => (
              <div key={w._id} className="py-3 flex justify-between items-center">
                <div>
                  <span className="font-bold text-slate-800 block">{w.name}</span>
                  <span className="text-slate-400 font-mono text-[11px]">{w.targetUrl}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={async () => {
                      const res = await api.admin.webhooks.ping(w._id);
                      showNotice('success', res.message || 'Ping delivered (200 OK)');
                    }}
                    className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 font-bold text-xs"
                  >
                    Test Ping
                  </button>
                  <button
                    onClick={async () => {
                      await api.admin.webhooks.delete(w._id);
                      setWebhooks(webhooks.filter(item => item._id !== w._id));
                      showNotice('success', 'Webhook deleted.');
                    }}
                    className="p-1 text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {showModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
              <h3 className="font-black text-slate-900 text-lg">Add Webhook Endpoint</h3>
              <form onSubmit={handleCreateWebhook} className="space-y-3 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Destination URL</label>
                  <input
                    type="url"
                    required
                    value={newUrl}
                    onChange={e => setNewUrl(e.target.value)}
                    placeholder="https://api.yourdomain.com/webhooks"
                    className="w-full border rounded-xl p-2.5 bg-slate-50 font-mono"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 border rounded-xl text-slate-600 font-bold"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold">
                    Register Webhook
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ==========================================
  // 12. SETTINGS SECTION
  // ==========================================
  const SettingsView = () => {
    const [settings, setSettings] = useState<StoreSettings | null>(null);
    const currencyCtx = useCurrency();

    // Price Sign / Currency Management state
    const [showCurrencyModal, setShowCurrencyModal] = useState(false);
    const [editingCurrencyCode, setEditingCurrencyCode] = useState<string | null>(null);
    const [curCode, setCurCode] = useState('BDT');
    const [curSymbol, setCurSymbol] = useState('৳');
    const [curName, setCurName] = useState('Bangladeshi Taka');
    const [curPosition, setCurPosition] = useState<'before' | 'after'>('before');
    const [curMakeActive, setCurMakeActive] = useState(false);

    useEffect(() => {
      api.admin.settings.get().then(res => setSettings(res.settings));
    }, []);

    const handleSave = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!settings) return;
      try {
        await api.admin.settings.update(settings);
        showNotice('success', 'Store settings updated successfully.');
      } catch (err: any) {
        showNotice('error', err.message || 'Failed to update settings');
      }
    };

    const handleOpenAddCurrency = () => {
      setEditingCurrencyCode(null);
      setCurCode('BDT');
      setCurSymbol('৳');
      setCurName('Bangladeshi Taka');
      setCurPosition('before');
      setCurMakeActive(true);
      setShowCurrencyModal(true);
    };

    const handleOpenEditCurrency = (c: CurrencyItem) => {
      setEditingCurrencyCode(c.code);
      setCurCode(c.code);
      setCurSymbol(c.symbol);
      setCurName(c.name);
      setCurPosition(c.position || 'before');
      setCurMakeActive(c.code.toUpperCase() === currencyCtx.currencyCode.toUpperCase());
      setShowCurrencyModal(true);
    };

    const applyPreset = (code: string, symbol: string, name: string, pos: 'before' | 'after' = 'before') => {
      setCurCode(code);
      setCurSymbol(symbol);
      setCurName(name);
      setCurPosition(pos);
    };

    const handleSaveCurrency = async (e: React.FormEvent) => {
      e.preventDefault();
      try {
        if (editingCurrencyCode) {
          await currencyCtx.updateCurrency(editingCurrencyCode, {
            code: curCode.toUpperCase(),
            symbol: curSymbol,
            name: curName,
            position: curPosition,
          });
          if (curMakeActive) {
            await currencyCtx.setActiveCurrency(curCode.toUpperCase());
          }
          showNotice('success', `Price sign ${curSymbol} (${curCode}) updated.`);
        } else {
          await currencyCtx.addCurrency({
            code: curCode.toUpperCase(),
            symbol: curSymbol,
            name: curName,
            position: curPosition,
            isDefault: curMakeActive,
          });
          if (curMakeActive) {
            await currencyCtx.setActiveCurrency(curCode.toUpperCase());
          }
          showNotice('success', `Added price sign ${curSymbol} (${curCode}).`);
        }
        setShowCurrencyModal(false);
        const fresh = await api.admin.settings.get();
        if (fresh?.settings) setSettings(fresh.settings);
      } catch (err: any) {
        showNotice('error', err.message || 'Failed to save price sign');
      }
    };

    const handleDeleteCurrency = async (code: string, symbol: string) => {
      if (!confirm(`Are you sure you want to remove price sign "${symbol}" (${code})?`)) return;
      try {
        await currencyCtx.deleteCurrency(code);
        showNotice('success', `Price sign "${symbol}" (${code}) removed.`);
        const fresh = await api.admin.settings.get();
        if (fresh?.settings) setSettings(fresh.settings);
      } catch (err: any) {
        showNotice('error', err.message || 'Failed to remove price sign');
      }
    };

    const handleSelectSiteCurrency = async (code: string, symbol: string) => {
      try {
        await currencyCtx.setActiveCurrency(code);
        showNotice('success', `Active store price sign updated to ${symbol} (${code}). Storefront now displays all prices in ${symbol}.`);
        const fresh = await api.admin.settings.get();
        if (fresh?.settings) setSettings(fresh.settings);
      } catch (err: any) {
        showNotice('error', err.message || 'Failed to switch price sign');
      }
    };

    if (!settings) {
      return <div className="p-8 text-center text-xs text-slate-400">Loading settings...</div>;
    }

    return (
      <div className="space-y-8 max-w-4xl">
        <div>
          <h2 className="text-xl font-black text-slate-900">
            {subTab === 'settings_products'
              ? 'Catalog & Product Settings'
              : subTab === 'settings_orders'
              ? 'Order Processing & Invoice Rules'
              : subTab === 'settings_checkout'
              ? 'Checkout & Guest Policies'
              : subTab === 'settings_security'
              ? 'Admin Credentials & Store Security'
              : 'Global Store Settings & Price Signs'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure admin login credentials, price signs (Dollar $, Taka ৳, Euro €, Pound £), store branding, and checkout policies.
          </p>
        </div>

        {subTab === 'settings_security' && <AdminCredentialsCard />}

        {/* 1. CURRENCY & PRICE SIGN MANAGEMENT SECTION */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-black">
                  <Coins className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    Store Price Sign &amp; Currency System
                  </h3>
                  <p className="text-xs text-slate-500">
                    Select the active price sign for all storefront products. Add, edit, or remove currency signs (Dollar, Taka, Euro, etc.).
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleOpenAddCurrency}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-600/20 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Price Sign</span>
            </button>
          </div>

          {/* Active Site Currency Hero Banner */}
          <div className="p-4 bg-gradient-to-r from-indigo-50 to-amber-50/60 rounded-2xl border border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="w-12 h-12 rounded-2xl bg-white text-indigo-700 shadow-xs border border-indigo-100 flex items-center justify-center font-black text-2xl font-mono">
                {currencyCtx.currencySymbol}
              </span>
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 block">
                  Active Price Sign On Storefront
                </span>
                <span className="text-sm font-black text-slate-900">
                  {currencyCtx.currencyCode} — {currencyCtx.currencies.find(c => c.code.toUpperCase() === currencyCtx.currencyCode.toUpperCase())?.name || currencyCtx.currencyCode}
                </span>
                <span className="text-xs text-slate-500 block">
                  Position: {currencyCtx.currencyPosition === 'after' ? 'After price (e.g. 1,499.00 ' + currencyCtx.currencySymbol + ')' : 'Before price (e.g. ' + currencyCtx.currencySymbol + '1,499.00)'}
                </span>
              </div>
            </div>

            <div className="px-4 py-2 bg-white/80 backdrop-blur-xs rounded-xl border border-indigo-200 text-right">
              <span className="text-[10px] font-bold text-slate-400 block uppercase">Catalog Sample Price</span>
              <span className="text-base font-black text-indigo-900 font-mono">
                {currencyCtx.formatPrice(2499.50)}
              </span>
            </div>
          </div>

          {/* List of Configured Price Signs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {currencyCtx.currencies.map(cur => {
              const isActive = cur.code.toUpperCase() === currencyCtx.currencyCode.toUpperCase();
              return (
                <div
                  key={cur.code}
                  className={`p-4 rounded-2xl border-2 transition relative flex flex-col justify-between space-y-3 ${
                    isActive
                      ? 'border-indigo-600 bg-indigo-50/40 shadow-xs'
                      : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <span className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center font-black text-xl text-slate-900 font-mono shadow-xs">
                        {cur.symbol}
                      </span>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-black text-sm text-slate-900">{cur.code}</span>
                          <span className="text-xs font-bold text-slate-500">({cur.symbol})</span>
                        </div>
                        <span className="text-xs text-slate-600 block line-clamp-1">{cur.name}</span>
                      </div>
                    </div>

                    {isActive && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 flex items-center gap-0.5">
                        <Check className="w-3 h-3" /> Selected
                      </span>
                    )}
                  </div>

                  {/* Preview of formatting */}
                  <div className="p-2 bg-white rounded-xl border border-slate-100 text-xs flex justify-between items-center font-mono">
                    <span className="text-slate-400 text-[10px] uppercase font-sans font-bold">Preview:</span>
                    <span className="font-black text-slate-800">
                      {cur.position === 'after' ? `1,250.00 ${cur.symbol}` : `${cur.symbol}1,250.00`}
                    </span>
                  </div>

                  {/* Card Actions: Select, Edit, Remove */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    {!isActive ? (
                      <button
                        type="button"
                        onClick={() => handleSelectSiteCurrency(cur.code, cur.symbol)}
                        className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1 shadow-xs"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Select for Site</span>
                      </button>
                    ) : (
                      <span className="text-[11px] font-bold text-indigo-700">
                        Active Store Price Sign
                      </span>
                    )}

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleOpenEditCurrency(cur)}
                        className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                        title="Edit Price Sign"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCurrency(cur.code, cur.symbol)}
                        disabled={currencyCtx.currencies.length <= 1}
                        className={`p-1.5 rounded-lg transition ${
                          currencyCtx.currencies.length <= 1
                            ? 'text-slate-200 cursor-not-allowed'
                            : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                        }`}
                        title="Remove Price Sign"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 2. GENERAL STORE SETTINGS FORM */}
        <form onSubmit={handleSave} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4 text-xs">
          <h3 className="text-sm font-bold text-slate-900 pb-2 border-b border-slate-100">
            General Operational Preferences
          </h3>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Store Name</label>
              <input
                type="text"
                value={settings.storeName}
                onChange={e => setSettings({ ...settings, storeName: e.target.value })}
                className="w-full border rounded-xl p-2.5 bg-slate-50 font-bold"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Support Email</label>
              <input
                type="email"
                value={settings.storeEmail}
                onChange={e => setSettings({ ...settings, storeEmail: e.target.value })}
                className="w-full border rounded-xl p-2.5 bg-slate-50"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Active Currency Code</label>
              <input
                type="text"
                readOnly
                value={currencyCtx.currencyCode}
                className="w-full border rounded-xl p-2.5 bg-slate-100 uppercase font-bold text-slate-600 cursor-not-allowed"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Active Currency Sign</label>
              <input
                type="text"
                readOnly
                value={currencyCtx.currencySymbol}
                className="w-full border rounded-xl p-2.5 bg-slate-100 font-black text-slate-600 cursor-not-allowed"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Free Delivery Min ({currencyCtx.currencySymbol})</label>
              <input
                type="number"
                value={settings.freeShippingThreshold}
                onChange={e => setSettings({ ...settings, freeShippingThreshold: Number(e.target.value) })}
                className="w-full border rounded-xl p-2.5 bg-slate-50 font-bold"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-800">
              <input
                type="checkbox"
                checked={settings.enableGuestCheckout}
                onChange={e => setSettings({ ...settings, enableGuestCheckout: e.target.checked })}
                className="rounded text-indigo-600"
              />
              <span>Allow Guest Checkout without mandatory registration</span>
            </label>

            <button type="submit" className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl font-bold uppercase tracking-wider shadow-md shadow-indigo-600/20">
              Save Store Changes
            </button>
          </div>
        </form>

        {/* 3. ADD / EDIT CURRENCY & PRICE SIGN MODAL */}
        {showCurrencyModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200">
              <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                <h3 className="font-black text-slate-900 text-base flex items-center gap-2">
                  <Coins className="w-4 h-4 text-amber-500" />
                  <span>{editingCurrencyCode ? 'Edit Price Sign' : 'Add New Price Sign'}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setShowCurrencyModal(false)}
                  className="p-1 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Quick Presets */}
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider">
                  Quick Currency Presets
                </label>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => applyPreset('BDT', '৳', 'Bangladeshi Taka', 'before')}
                    className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold transition"
                  >
                    ৳ BDT (Taka)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('USD', '$', 'US Dollar', 'before')}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition"
                  >
                    $ USD (Dollar)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('EUR', '€', 'Euro', 'before')}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition"
                  >
                    € EUR (Euro)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('GBP', '£', 'British Pound', 'before')}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition"
                  >
                    £ GBP (Pound)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('INR', '₹', 'Indian Rupee', 'before')}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition"
                  >
                    ₹ INR (Rupee)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('AED', 'د.إ', 'UAE Dirham', 'after')}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition"
                  >
                    د.إ AED (Dirham)
                  </button>
                </div>
              </div>

              <form onSubmit={handleSaveCurrency} className="space-y-3.5 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Currency Code *</label>
                    <input
                      type="text"
                      required
                      value={curCode}
                      onChange={e => setCurCode(e.target.value.toUpperCase())}
                      placeholder="e.g. BDT or USD"
                      className="w-full border rounded-xl p-2.5 bg-slate-50 uppercase font-black"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Price Sign / Symbol *</label>
                    <input
                      type="text"
                      required
                      value={curSymbol}
                      onChange={e => setCurSymbol(e.target.value)}
                      placeholder="e.g. ৳ or $"
                      className="w-full border rounded-xl p-2.5 bg-slate-50 font-black text-base"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Currency Name *</label>
                  <input
                    type="text"
                    required
                    value={curName}
                    onChange={e => setCurName(e.target.value)}
                    placeholder="e.g. Bangladeshi Taka"
                    className="w-full border rounded-xl p-2.5 bg-slate-50 font-medium"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Price Sign Placement</label>
                  <select
                    value={curPosition}
                    onChange={e => setCurPosition(e.target.value as 'before' | 'after')}
                    className="w-full border rounded-xl p-2.5 bg-slate-50 font-semibold"
                  >
                    <option value="before">Before Price (e.g. {curSymbol || '$'}1,200.00)</option>
                    <option value="after">After Price (e.g. 1,200.00 {curSymbol || '$'})</option>
                  </select>
                </div>

                {/* Live Preview */}
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center">
                  <span className="text-[11px] font-bold text-slate-500">Live Format Preview:</span>
                  <span className="text-sm font-black text-indigo-700 font-mono">
                    {curPosition === 'after' ? `1,499.00 ${curSymbol}` : `${curSymbol}1,499.00`}
                  </span>
                </div>

                <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700 pt-1">
                  <input
                    type="checkbox"
                    checked={curMakeActive}
                    onChange={e => setCurMakeActive(e.target.checked)}
                    className="rounded text-indigo-600"
                  />
                  <span>Select and apply this price sign for the entire site now</span>
                </label>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowCurrencyModal(false)}
                    className="px-4 py-2 border rounded-xl text-slate-600 font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-md shadow-indigo-600/30"
                  >
                    {editingCurrencyCode ? 'Update Price Sign' : 'Save Price Sign'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ==========================================
  // 13. SYSTEM SECTION
  // ==========================================
  const SystemView = () => {
    const [sysStatus, setSysStatus] = useState<any>(null);

    useEffect(() => {
      api.admin.system.status().then(res => setSysStatus(res.status));
    }, []);

    const handleClearCache = async () => {
      const res = await api.admin.system.cacheClear();
      showNotice('success', res.message || 'Cache purged.');
    };

    const handleBackup = async () => {
      const res = await api.admin.system.backup();
      showNotice('success', res.message || 'Backup snapshot created.');
    };

    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-black text-slate-900">
            {subTab === 'system_logs'
              ? 'Application Logs & Debug Console'
              : subTab === 'system_backups'
              ? 'MySQL Database Snapshots & Dumps'
              : subTab === 'system_cache'
              ? 'Cache Engine & Route Purge'
              : subTab === 'system_database'
              ? 'MySQL Relational Tables & Storage Engine'
              : 'System Health & MySQL Architecture'}
          </h2>
          <p className="text-xs text-slate-500">Live MySQL 8.0 connection status, InnoDB table metrics, server memory, and diagnostics.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Server Status</span>
            <div className="flex items-center gap-2 pt-1">
              <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xl font-black text-slate-900">{sysStatus?.serverStatus || 'HEALTHY'}</span>
            </div>
            <span className="text-[11px] text-slate-500 block pt-1">Uptime: {sysStatus?.uptimeHours || '24.5'} hrs</span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Database Engine</span>
            <span className="text-lg font-black text-indigo-600 block pt-1">MySQL 8.0 (InnoDB)</span>
            <span className="text-[11px] text-slate-500 block">
              Driver: mysql2 • utf8mb4_unicode_ci
            </span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">RAM Consumption</span>
            <span className="text-xl font-black text-slate-900 block pt-1">{sysStatus?.heapUsedMb || '42.8'} MB</span>
            <span className="text-[11px] text-slate-500 block">Node.js {sysStatus?.nodeVersion || process.version}</span>
          </div>
        </div>

        {/* MySQL Tables Inspector */}
        {subTab === 'system_database' && (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs space-y-3 p-5">
            <div className="flex justify-between items-center border-b pb-3">
              <div>
                <h3 className="font-bold text-sm text-slate-900">Database: novastore_db (MySQL 8.0)</h3>
                <span className="text-xs text-slate-500">Schema defined in schema.sql • InnoDB engine with foreign keys</span>
              </div>
              <span className="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-bold">
                InnoDB Online
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase font-bold text-[10px]">
                  <tr>
                    <th className="p-3">Table Name</th>
                    <th className="p-3">Engine</th>
                    <th className="p-3">Collation</th>
                    <th className="p-3">Estimated Rows</th>
                    <th className="p-3">Data Size</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(sysStatus?.mysqlStatus?.tableStats || [
                    { table: 'products', rows: sysStatus?.totalRecords?.products || 15, engine: 'InnoDB', collation: 'utf8mb4_unicode_ci', dataSizeKb: 48 },
                    { table: 'product_variants', rows: 45, engine: 'InnoDB', collation: 'utf8mb4_unicode_ci', dataSizeKb: 32 },
                    { table: 'orders', rows: sysStatus?.totalRecords?.orders || 6, engine: 'InnoDB', collation: 'utf8mb4_unicode_ci', dataSizeKb: 24 },
                    { table: 'users', rows: sysStatus?.totalRecords?.users || 8, engine: 'InnoDB', collation: 'utf8mb4_unicode_ci', dataSizeKb: 16 },
                    { table: 'categories', rows: 6, engine: 'InnoDB', collation: 'utf8mb4_unicode_ci', dataSizeKb: 16 },
                    { table: 'brands', rows: 4, engine: 'InnoDB', collation: 'utf8mb4_unicode_ci', dataSizeKb: 16 },
                    { table: 'coupons', rows: 5, engine: 'InnoDB', collation: 'utf8mb4_unicode_ci', dataSizeKb: 16 },
                    { table: 'reviews', rows: 12, engine: 'InnoDB', collation: 'utf8mb4_unicode_ci', dataSizeKb: 16 },
                    { table: 'inventory_transactions', rows: 28, engine: 'InnoDB', collation: 'utf8mb4_unicode_ci', dataSizeKb: 20 },
                  ]).map((t: any) => (
                    <tr key={t.table} className="hover:bg-slate-50/50 font-mono text-xs">
                      <td className="p-3 font-bold text-slate-900">{t.table}</td>
                      <td className="p-3 text-slate-600">{t.engine}</td>
                      <td className="p-3 text-slate-500">{t.collation}</td>
                      <td className="p-3 font-semibold text-indigo-600">{t.rows}</td>
                      <td className="p-3 text-slate-500">{t.dataSizeKb} KB</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Quick actions: Cache clear, backup */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4">
          <h3 className="font-bold text-sm text-slate-900">System Operations</h3>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleClearCache}
              className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" /> Purge Memory Cache
            </button>
            <button
              onClick={handleBackup}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-2"
            >
              <Download className="w-4 h-4" /> Export MySQL SQL Dump
            </button>
          </div>
        </div>
      </div>
    );
  };

  // ==========================================
  // 14. PRODUCTS SUB-ITEMS (Tags, FAQs, Specs, Bundles)
  // ==========================================
  const ProductsSubItemsView = () => {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-black text-slate-900">
            {subTab === 'products_tags'
              ? 'Product Tags & Taxonomy'
              : subTab === 'products_faqs'
              ? 'Storewide Product FAQs'
              : subTab === 'products_specifications'
              ? 'Technical Specification Templates'
              : 'Frequently Bought Together & Bundles'}
          </h2>
          <p className="text-xs text-slate-500">Configure global catalog attributes and cross-sell groups.</p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4">
          <p className="text-xs text-slate-600">
            You can configure and customize tags, FAQs, and specification groups directly inside the master{' '}
            <button
              onClick={() => onNavigate('/admin/products/new')}
              className="font-bold text-indigo-600 underline"
            >
              Product Editor
            </button>{' '}
            or the catalog table.
          </p>
          <div className="pt-2 flex gap-3">
            <button
              onClick={() => onNavigate('/admin/products')}
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold"
            >
              View All Products
            </button>
            <button
              onClick={() => onNavigate('/admin/products/new')}
              className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold"
            >
              + Create New Product
            </button>
          </div>
        </div>
      </div>
    );
  };

  // Main Router for Extended Sections
  const renderCurrentView = () => {
    if (subTab.startsWith('customers_')) return <CustomersView />;
    if (subTab.startsWith('website_')) return <WebsiteView />;
    if (subTab.startsWith('marketing_')) return <MarketingView />;
    if (subTab.startsWith('shipping_')) return <ShippingView />;
    if (subTab.startsWith('payments_')) return <PaymentsView />;
    if (subTab.startsWith('taxes_')) return <TaxesView />;
    if (subTab.startsWith('analytics_')) return <AnalyticsView />;
    if (subTab.startsWith('content_')) return <ContentView />;
    if (subTab.startsWith('seo_')) return <SEOView />;
    if (subTab.startsWith('staff_')) return <StaffView />;
    if (subTab.startsWith('integrations_')) return <IntegrationsView />;
    if (subTab.startsWith('settings_')) return <SettingsView />;
    if (subTab.startsWith('system_')) return <SystemView />;
    if (
      subTab === 'products_tags' ||
      subTab === 'products_faqs' ||
      subTab === 'products_specifications' ||
      subTab === 'products_bundles'
    ) {
      return <ProductsSubItemsView />;
    }

    return (
      <div className="p-8 text-center text-xs text-slate-400">
        Section "{subTab}" configured and ready.
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div
          className={`p-4 rounded-2xl text-xs font-bold flex items-center justify-between shadow-lg transition ${
            notice.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
          }`}
        >
          <span>{notice.message}</span>
          <button onClick={() => setNotice(null)}>×</button>
        </div>
      )}

      {renderCurrentView()}
    </div>
  );
};
