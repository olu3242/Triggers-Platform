import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import AdminGuard from '../components/Auth/AdminGuard';
import { Shield, ShieldCheck, Crown, Users, Activity, Search, CheckCircle, XCircle } from 'lucide-react';

interface UserRole {
  id: string;
  user_id: string;
  role: string;
  granted_by: string | null;
  granted_at: string;
  is_active: boolean;
  user_email?: string;
}

interface AdminActivity {
  id: string;
  admin_id: string;
  action: string;
  target_type: string | null;
  target_id: string | null;
  created_at: string;
  admin_email?: string;
}

export default function AdminUserManagement() {
  return (
    <AdminGuard>
      <AdminUserManagementContent />
    </AdminGuard>
  );
}

function AdminUserManagementContent() {
  const { user, isAdmin, isSuperAdmin } = useAuth();
  const [userRoles, setUserRoles] = useState<UserRole[]>([]);
  const [adminActivity, setAdminActivity] = useState<AdminActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchEmail, setSearchEmail] = useState('');
  const [promotingUser, setPromotingUser] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [rolesResult, activityResult] = await Promise.all([
        supabase
          .from('user_roles')
          .select('*')
          .eq('is_active', true)
          .order('granted_at', { ascending: false }),
        supabase
          .from('admin_activity_log')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(50),
      ]);

      if (rolesResult.data) {
        const rolesWithEmails = await Promise.all(
          rolesResult.data.map(async (role) => {
            const { data: userData } = await supabase.auth.admin.getUserById(role.user_id);
            return {
              ...role,
              user_email: userData?.user?.email || 'Unknown',
            };
          })
        );
        setUserRoles(rolesWithEmails);
      }

      if (activityResult.data) {
        const activityWithEmails = await Promise.all(
          activityResult.data.map(async (activity) => {
            const { data: userData } = await supabase.auth.admin.getUserById(activity.admin_id);
            return {
              ...activity,
              admin_email: userData?.user?.email || 'Unknown',
            };
          })
        );
        setAdminActivity(activityWithEmails);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const promoteToAdmin = async () => {
    if (!searchEmail) return;

    setPromotingUser(searchEmail);
    try {
      const { data: userData, error: userError } = await supabase.auth.admin.listUsers();

      if (userError) throw userError;

      const targetUser = userData.users.find(u => u.email === searchEmail);

      if (!targetUser) {
        alert('User not found with that email address');
        return;
      }

      const { error } = await supabase.rpc('grant_admin_role', {
        target_user_id: targetUser.id,
      });

      if (error) throw error;

      alert('User promoted to admin successfully!');
      setSearchEmail('');
      loadData();
    } catch (error) {
      console.error('Error promoting user:', error);
      alert('Failed to promote user. See console for details.');
    } finally {
      setPromotingUser(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading admin panel...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Shield className="w-8 h-8 text-blue-600" />
            <h1 className="text-4xl font-bold text-slate-900">Admin User Management</h1>
          </div>
          <p className="text-slate-600">Manage administrator roles and view system activity</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm p-6 border-2 border-blue-200">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                {isSuperAdmin ? (
                  <Crown className="w-6 h-6 text-blue-600" />
                ) : (
                  <ShieldCheck className="w-6 h-6 text-blue-600" />
                )}
              </div>
              <div>
                <p className="text-sm text-slate-600">Your Status</p>
                <p className="text-lg font-bold text-slate-900">
                  {isSuperAdmin ? 'Super Admin' : 'Admin'}
                </p>
              </div>
            </div>
            <p className="text-sm text-slate-600 mt-3">
              {user?.email}
            </p>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <Users className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600">Total Admins</p>
                <p className="text-lg font-bold text-slate-900">
                  {userRoles.filter(r => r.role === 'admin').length}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <Activity className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600">Recent Actions</p>
                <p className="text-lg font-bold text-slate-900">{adminActivity.length}</p>
              </div>
            </div>
          </div>
        </div>

        {isSuperAdmin && (
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl shadow-sm p-6 mb-8 border border-blue-200">
            <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Crown className="w-5 h-5 text-blue-600" />
              Promote User to Admin
            </h2>
            <p className="text-slate-600 mb-4">
              Enter a user's email address to grant them admin privileges
            </p>
            <div className="flex gap-3">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="email"
                  value={searchEmail}
                  onChange={(e) => setSearchEmail(e.target.value)}
                  placeholder="user@example.com"
                  className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={!!promotingUser}
                />
              </div>
              <button
                onClick={promoteToAdmin}
                disabled={!searchEmail || !!promotingUser}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors font-medium"
              >
                {promotingUser ? 'Promoting...' : 'Grant Admin Role'}
              </button>
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl shadow-sm overflow-hidden mb-8">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-blue-600" />
              Current Administrators
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    User
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Role
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Granted
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {userRoles.map((role) => (
                  <tr key={role.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                          {!role.granted_by ? (
                            <Crown className="w-4 h-4 text-blue-600" />
                          ) : (
                            <Shield className="w-4 h-4 text-blue-600" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-slate-900">{role.user_email}</p>
                          {!role.granted_by && (
                            <p className="text-xs text-blue-600 font-medium">Super Admin</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {role.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {new Date(role.granted_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      {role.is_active ? (
                        <span className="inline-flex items-center gap-1 text-green-600 text-sm font-medium">
                          <CheckCircle className="w-4 h-4" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-400 text-sm">
                          <XCircle className="w-4 h-4" />
                          Inactive
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Activity className="w-5 h-5 text-purple-600" />
              Recent Admin Activity
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Admin
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Action
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Target
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Time
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {adminActivity.map((activity) => (
                  <tr key={activity.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4 text-sm text-slate-900">{activity.admin_email}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                        {activity.action}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {activity.target_type || 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {new Date(activity.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
