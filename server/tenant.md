# Admin Portal - Tenant Management Module Structure

## Overview

Admin portal mein tenant management ke liye **sirf 2 main modules** banane honge:

1. **Tenants Module** - Tenant/organization management (tenant details page mein tabs: Users, Plans, Subscriptions)
2. **Users Module** - Global users management (sab tenants ke)

Tenant Users, Plans, aur Subscriptions - yeh sab **Tenant Details page ke tabs** mein dikhenge, separate modules nahi honge.

## Module Structure

### 1. **Tenants Module** (`features/tenants/`)

Tenant/organization management ke liye:

#### Pages:

- **Tenants List Page** (`pages/tenants-list/`)
  - All tenants ki list (table/cards)
  - Search, filter (by status, plan, date)
  - Pagination
  - Actions: View, Edit, Activate/Deactivate, Delete
  - Columns: Name, Slug, Subdomain, Status, Plan, Users Count, Created Date

- **Tenant Details Page** (`pages/tenant-details/`)
  - Single tenant ka complete view
  - Tenant info section: Name, Slug, Subdomain, Domain, Logo, Settings, Status
  - **Tabs for related data:**
    - **Users Tab**: Tenant users list
      - Search, filter (by role, status, joined date)
      - Columns: User Name, Email, Roles, Joined Date, Status
      - Actions: View User Details, Edit Roles, Remove from Tenant, Activate/Deactivate
      - "Add User" button (existing user ko tenant mein add karne ke liye)
    - **Subscription Tab**: Current subscription details
      - Current plan info (Plan name, Price, Interval)
      - Status: ACTIVE, CANCELLED, EXPIRED, TRIAL, SUSPENDED
      - Billing period: Start, End dates
      - Trial info: Trial end date
      - Stripe integration: Customer ID, Subscription ID
      - Actions: Change Plan, Cancel, Suspend, Reactivate
    - **Plans Tab**: Available plans aur current plan comparison
      - All available plans ki list (FREE, BASIC, PROFESSIONAL, ENTERPRISE)
      - Current plan highlighted
      - Plan features comparison
      - "Upgrade/Downgrade Plan" action
    - **Roles Tab**: Tenant roles management
      - List of all roles in tenant
      - Role permissions
      - Create/Edit/Delete roles
    - **Invitations Tab**: Pending/accepted invitations
      - List of invitations
      - Status: PENDING, ACCEPTED, REJECTED, EXPIRED
      - Actions: Resend, Cancel invitation
    - **Audit Logs Tab**: Tenant activity history
      - All actions performed in tenant
      - Filter by action type, user, date
  - Actions: Edit Tenant, Suspend Tenant, Delete Tenant

- **Create/Edit Tenant Page** (`pages/tenant-form/`)
  - Form fields: Name, Slug, Subdomain, Domain, Logo upload, Settings (JSON editor)
  - Validation
  - Create/Update functionality

---

### 2. **Users Module** (`features/users/`)

Global users ko manage karne ke liye (sab tenants ke):

#### Pages:

- **Users List Page** (`pages/users-list/`)
  - All users ki global list
  - Search, filter (by email, status, verification status)
  - Columns: Name, Email, Email Verified, Status, Tenants Count, Last Login
  - Actions: View, Edit, Activate/Deactivate, Delete

- **User Details Page** (`pages/user-details/`)
  - User ka complete profile
  - Personal info section: Name, Email, Avatar, Verification Status, Status
  - **Tabs for related data:**
    - **Tenants Tab**: List of all tenants user belongs to
      - Tenant name, role in tenant, joined date, status
      - Actions: View Tenant, Remove from Tenant
    - **Sessions Tab**: Active sessions management
      - List of active sessions
      - IP Address, User Agent, Last Activity
      - Actions: Revoke Session, Revoke All Sessions
    - **Audit Logs Tab**: User activity history
      - All actions performed by user
      - Filter by action type, tenant, date
  - Actions: Edit User, Suspend User, Delete User

- **Create/Edit User Page** (`pages/user-form/`)
  - Form: Name, Email, Password, Avatar
  - Email verification toggle
  - Status toggle

---

## Additional Shared Components

### Common Components (jo multiple modules mein use honge):

1. **Data Table Component** - Reusable table with sorting, filtering, pagination
2. **Status Badge Component** - Status display (Active/Inactive, etc.)
3. **Search Filter Component** - Search and filter bar
4. **Confirmation Dialog** - Delete/action confirmations
5. **Form Components** - Reusable form inputs
6. **Breadcrumb Component** - Navigation breadcrumbs

---

## Route Structure

```
/admin
  /tenants
    /list                    → Tenants List
    /create                  → Create Tenant
    /:id                     → Tenant Details (with tabs: Users, Subscription, Plans, Roles, Invitations, Audit Logs)
    /:id/edit                → Edit Tenant
  
  /users
    /list                    → Users List
    /create                  → Create User
    /:id                     → User Details (with tabs: Tenants, Sessions, Audit Logs)
    /:id/edit                → Edit User
```

---

## Navigation Structure

Admin portal ke main navigation mein yeh sections honge:

```
Admin Portal
├── Dashboard (overview stats)
├── Tenants
│   ├── All Tenants
│   └── Create Tenant
└── Users
    ├── All Users
    └── Create User
```

**Note**: Plans aur Subscriptions tenant details page ke tabs mein dikhenge, separate navigation items nahi honge.

---

## Key Features per Module

### Tenants Module:

- ✅ List all tenants with filters
- ✅ Create/Edit tenant
- ✅ View tenant details with tabs:
  - **Users Tab**: Manage tenant users, assign roles, add/remove users
  - **Subscription Tab**: View current subscription, change plan, manage billing
  - **Plans Tab**: View available plans, compare features, upgrade/downgrade
  - **Roles Tab**: Manage tenant roles and permissions
  - **Invitations Tab**: View and manage invitations
  - **Audit Logs Tab**: View tenant activity history
- ✅ Activate/Deactivate tenant

### Users Module:

- ✅ List all global users
- ✅ Create/Edit user
- ✅ View user details with tabs:
  - **Tenants Tab**: View all tenants user belongs to
  - **Sessions Tab**: Manage active sessions, revoke sessions
  - **Audit Logs Tab**: View user activity history
- ✅ Email verification status
- ✅ Activate/Deactivate user

---

## Data Flow

```
Admin User
  ↓
Selects Module (Tenants/Users/Plans/Subscriptions)
  ↓
Views List Page
  ↓
Clicks on Item
  ↓
Views Details Page
  ↓
Performs Action (Edit/Delete/Change Status)
  ↓
API Call to Backend
  ↓
Update UI
```

---

## Important Notes

1. **Permissions**: Admin portal ke liye proper role-based access control (RBAC) implement karna hoga
2. **API Endpoints**: Backend mein yeh endpoints banane honge:

   - `/api/v1/admin/tenants/*` (CRUD operations)
   - `/api/v1/admin/tenants/:id/users/*` (tenant users management)
   - `/api/v1/admin/tenants/:id/subscription/*` (subscription management)
   - `/api/v1/admin/tenants/:id/plans/*` (plans listing, change plan)
   - `/api/v1/admin/users/*` (CRUD operations)

3. **Guards**: Admin routes ke liye special guard (admin role check)

4. **Services**: Har module ke liye dedicated service:

   - `TenantService` (tenants CRUD, tenant users, subscriptions, plans)
   - `UserService` (users CRUD, user sessions, user tenants)

5. **Models**: TypeScript interfaces/models har entity ke liye:

   - `Tenant`, `User`, `Plan`, `Subscription`, `TenantUser`, etc.

---

## Summary

Total **2 main modules** banane honge:

1. **Tenants Module** - 3 pages:

   - Tenants List Page
   - Tenant Details Page (with tabs: Users, Subscription, Plans, Roles, Invitations, Audit Logs)
   - Create/Edit Tenant Page

2. **Users Module** - 3 pages:

   - Users List Page
   - User Details Page (with tabs: Tenants, Sessions, Audit Logs)
   - Create/Edit User Page

**Important**: Tenant Users, Plans, aur Subscriptions - yeh sab **Tenant Details page ke tabs** mein dikhenge. Separate modules nahi banenge.

Plus shared components (DataTable, StatusBadge, SearchFilter, etc.) aur services (TenantService, UserService). Yeh structure admin portal ko complete tenant management system provide karega.