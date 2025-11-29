import React, { useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Edit2, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export interface User {
  studentId: string;
  name: string;
  email: string;
  role: 'student' | 'admin';
}

interface UserListProps {
  users: User[];
  onUserCreated?: (user: User) => void;
  onUserUpdated?: (user: User) => void;
  onUserDeleted?: (studentId: string) => void;
}


const UserList: React.FC<UserListProps> = ({ users, onUserCreated, onUserUpdated, onUserDeleted }) => {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [userToEdit, setUserToEdit] = useState<User | null>(null);
  const [form, setForm] = useState({ studentId: '', name: '', email: '', password: '', role: 'student' });
  const [fieldErrors, setFieldErrors] = useState<{ [k: string]: string }>({});
  const [successMsg, setSuccessMsg] = useState('');
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const handleOpenCreate = () => {
    setForm({ studentId: '', name: '', email: '', password: '', role: 'student' });
    setError('');
    setShowCreateModal(true);
  };
  const handleOpenEdit = (u: User) => {
    setUserToEdit(u);
    setForm({ studentId: u.studentId, name: u.name, email: u.email, password: '', role: u.role });
    setFieldErrors({});
    setError('');
    setShowEditModal(true);
  };
  const handleCreate = async () => {
    setCreating(true);
    setError('');
    setSuccessMsg('');
    setFieldErrors({});
    // Client-side validation
    const errs: any = {};
    if (!form.studentId) errs.studentId = 'Student ID is required';
    if (!form.name) errs.name = 'Name is required';
    if (!form.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = 'Valid email is required';
    if (!form.password || form.password.length < 6) errs.password = 'Password must be at least 6 characters';
    if (Object.keys(errs).length > 0) { setFieldErrors(errs); setCreating(false); return; }
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(form),
      });
      if (res.ok) {
        const user = await res.json();
        onUserCreated?.(user);
        setShowCreateModal(false);
        setSuccessMsg('User created successfully');
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to create user');
      }
    } catch {
      setError('Network error');
    }
    setCreating(false);
  };
  const handleDelete = async () => {
    if (!userToDelete) return;
    setDeleting(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await fetch(`/api/admin/users/${userToDelete.studentId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (res.ok) {
        onUserDeleted?.(userToDelete.studentId);
        setShowDeleteModal(false);
        setUserToDelete(null);
        setSuccessMsg('User deleted successfully');
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to delete user');
      }
    } catch (err) {
      console.error('Delete error:', err);
      setError('Network error: ' + (err instanceof Error ? err.message : 'Unknown error'));
    }
    setDeleting(false);
  };

  const closeEdit = () => {
    setShowEditModal(false);
    setUserToEdit(null);
    setForm({ studentId: '', name: '', email: '', password: '', role: 'student' });
    setFieldErrors({});
    setError('');
  };

  const handleUpdate = async () => {
    if (!userToEdit) return;
    setCreating(true);
    setError('');
    setFieldErrors({});
    const errs: any = {};
    if (!form.name) errs.name = 'Name is required';
    if (!form.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = 'Valid email is required';
    if (Object.keys(errs).length > 0) { setFieldErrors(errs); setCreating(false); return; }
    try {
      const payload: any = { name: form.name, email: form.email, role: form.role };
      if (form.password) payload.password = form.password;
      const res = await fetch(`/api/admin/users/${form.studentId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const updated = await res.json();
        onUserUpdated?.(updated);
        setShowEditModal(false);
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to update user');
      }
    } catch (e) {
      console.error(e);
      setError('Network error');
    }
    setCreating(false);
  };

  return (
    <Card className="mb-4">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Users</CardTitle>
        <Button onClick={handleOpenCreate} size="sm">Create User</Button>
      </CardHeader>

      <CardContent>
        {users.length === 0 ? (
          <p className="text-muted-foreground">No users found.</p>
        ) : (
          <div className="w-full overflow-auto">
            <table className="min-w-full text-sm divide-y">
              <thead>
                <tr className="bg-muted">
                  <th className="text-left font-semibold px-4 py-2">User</th>
                  <th className="text-left font-semibold px-4 py-2">Email</th>
                  <th className="text-left font-semibold px-4 py-2">Role</th>
                  <th className="text-left font-semibold px-4 py-2">Student ID</th>
                  <th className="px-4 py-2" />
                </tr>
              </thead>
              <tbody className="bg-background">
                {users.map((u) => (
                  <tr key={u.studentId} className="hover:bg-muted/50 transition-colors">
                    <td className="px-4 py-3 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 text-white flex items-center justify-center font-medium">{u.name.split(' ').map(n=>n[0]).slice(0,2).join('')}</div>
                      <div>
                        <div className="font-medium">{u.name}</div>
                        <div className="text-xs text-muted-foreground">Joined • —</div>
                      </div>
                    </td>
                    <td className="px-4 py-3">{u.email}</td>
                    <td className="px-4 py-3">{u.role === 'admin' ? <span className="inline-block bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full text-xs">Admin</span> : <span className="inline-block bg-slate-100 text-slate-800 px-2 py-0.5 rounded-full text-xs">Student</span>}</td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">{u.studentId}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button size="sm" variant="ghost" onClick={() => handleOpenEdit(u)} className="flex items-center gap-2">
                          <Edit2 className="w-4 h-4" /> Edit
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => { setUserToDelete(u); setShowDeleteModal(true); }} className="flex items-center gap-2">
                          <Trash2 className="w-4 h-4" /> Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>

      {/* Create User Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create User</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Input placeholder="Student ID" value={form.studentId} onChange={e => setForm(f => ({ ...f, studentId: e.target.value }))} />
              {fieldErrors.studentId && <div className="text-sm text-red-500 mt-1">{fieldErrors.studentId}</div>}
            </div>

            <div>
              <Input placeholder="Full name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              {fieldErrors.name && <div className="text-sm text-red-500 mt-1">{fieldErrors.name}</div>}
            </div>

            <div>
              <Input placeholder="Email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              {fieldErrors.email && <div className="text-sm text-red-500 mt-1">{fieldErrors.email}</div>}
            </div>

            <div>
              <Input placeholder="Password (min 6 chars)" type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />
              {fieldErrors.password && <div className="text-sm text-red-500 mt-1">{fieldErrors.password}</div>}
            </div>

            <div>
              <select className="w-full rounded-md border border-input bg-background px-3 py-2" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
                <option value="student">Student</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            {error && <div className="text-red-500 text-sm">{error}</div>}
            {successMsg && <div className="text-green-600 text-sm">{successMsg}</div>}

            <div className="flex items-center justify-end gap-2 mt-2">
              <Button variant="outline" onClick={() => setShowCreateModal(false)}>Cancel</Button>
              <Button onClick={handleCreate} disabled={creating}>{creating ? 'Creating...' : 'Create User'}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit User Modal */}
      <Dialog open={showEditModal} onOpenChange={val => { if (!val) closeEdit(); setShowEditModal(val); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Input placeholder="Student ID" value={form.studentId} disabled />
            </div>

            <div>
              <Input placeholder="Full name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              {fieldErrors.name && <div className="text-sm text-red-500 mt-1">{fieldErrors.name}</div>}
            </div>

            <div>
              <Input placeholder="Email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              {fieldErrors.email && <div className="text-sm text-red-500 mt-1">{fieldErrors.email}</div>}
            </div>

            <div>
              <Input placeholder="Password (leave empty to keep)" type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />
            </div>

            <div>
              <select className="w-full rounded-md border border-input bg-background px-3 py-2" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
                <option value="student">Student</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            {error && <div className="text-red-500 text-sm">{error}</div>}

            <div className="flex items-center justify-end gap-2 mt-2">
              <Button variant="outline" onClick={() => closeEdit()}>Cancel</Button>
              <Button onClick={handleUpdate} disabled={creating}>{creating ? 'Saving...' : 'Save changes'}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete User Confirmation Modal */}
      <Dialog open={showDeleteModal} onOpenChange={setShowDeleteModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete User</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete user "{userToDelete?.name}" ({userToDelete?.studentId})? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          {error && <div className="text-red-500 text-sm">{error}</div>}
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => { setShowDeleteModal(false); setError(''); }}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>{deleting ? 'Deleting...' : 'Delete'}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

export default UserList;
