--
-- PostgreSQL database dump
--

\restrict cBWQ6i80ta3zxv8s1UcJL3h6WwXXKf2WiBKr4KNGdHuggRpa442LGk33zz0PJcg

-- Dumped from database version 16.11 (Ubuntu 16.11-0ubuntu0.24.04.1)
-- Dumped by pg_dump version 16.11 (Ubuntu 16.11-0ubuntu0.24.04.1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: postgres
--

-- *not* creating schema, since initdb creates it


ALTER SCHEMA public OWNER TO postgres;

--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: postgres
--

COMMENT ON SCHEMA public IS '';


--
-- Name: AdminRole; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."AdminRole" AS ENUM (
    'SUPER_ADMIN',
    'ADMIN',
    'SUPPORT',
    'FINANCE',
    'SECURITY'
);


ALTER TYPE public."AdminRole" OWNER TO postgres;

--
-- Name: AuditAction; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."AuditAction" AS ENUM (
    'CREATE',
    'UPDATE',
    'DELETE',
    'LOGIN',
    'LOGOUT',
    'PERMISSION_CHANGE',
    'ROLE_CHANGE'
);


ALTER TYPE public."AuditAction" OWNER TO postgres;

--
-- Name: InvitationStatus; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."InvitationStatus" AS ENUM (
    'PENDING',
    'ACCEPTED',
    'REJECTED',
    'EXPIRED'
);


ALTER TYPE public."InvitationStatus" OWNER TO postgres;

--
-- Name: SessionStatus; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."SessionStatus" AS ENUM (
    'ACTIVE',
    'EXPIRED',
    'REVOKED'
);


ALTER TYPE public."SessionStatus" OWNER TO postgres;

--
-- Name: SubscriptionStatus; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."SubscriptionStatus" AS ENUM (
    'ACTIVE',
    'CANCELLED',
    'EXPIRED',
    'TRIAL',
    'SUSPENDED'
);


ALTER TYPE public."SubscriptionStatus" OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: _prisma_migrations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public._prisma_migrations (
    id character varying(36) NOT NULL,
    checksum character varying(64) NOT NULL,
    finished_at timestamp with time zone,
    migration_name character varying(255) NOT NULL,
    logs text,
    rolled_back_at timestamp with time zone,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    applied_steps_count integer DEFAULT 0 NOT NULL
);


ALTER TABLE public._prisma_migrations OWNER TO postgres;

--
-- Name: admin_users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.admin_users (
    id uuid NOT NULL,
    permissions jsonb,
    "lastLoginAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    avatar text,
    "backendRoleId" uuid,
    bio text,
    department text,
    designation text,
    email text NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL,
    name text,
    password text NOT NULL,
    phone text
);


ALTER TABLE public.admin_users OWNER TO postgres;

--
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.audit_logs (
    action public."AuditAction" NOT NULL,
    resource text NOT NULL,
    "resourceId" text,
    details jsonb,
    "ipAddress" text,
    "userAgent" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    id uuid NOT NULL,
    "tenantId" uuid,
    "adminUserId" uuid,
    "tenantUserId" text
);


ALTER TABLE public.audit_logs OWNER TO postgres;

--
-- Name: backend_role_permissions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.backend_role_permissions (
    id uuid NOT NULL,
    "backendRoleId" uuid NOT NULL,
    "permissionId" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.backend_role_permissions OWNER TO postgres;

--
-- Name: backend_roles; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.backend_roles (
    id uuid NOT NULL,
    name text NOT NULL,
    description text,
    "isSystem" boolean DEFAULT false NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.backend_roles OWNER TO postgres;

--
-- Name: invitations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.invitations (
    email text NOT NULL,
    "invitedBy" text NOT NULL,
    token text NOT NULL,
    status public."InvitationStatus" DEFAULT 'PENDING'::public."InvitationStatus" NOT NULL,
    "expiresAt" timestamp(3) without time zone NOT NULL,
    "acceptedAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    id uuid NOT NULL,
    "tenantId" uuid NOT NULL,
    "roleId" uuid,
    "backendRoleId" uuid
);


ALTER TABLE public.invitations OWNER TO postgres;

--
-- Name: llm_master; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.llm_master (
    id text NOT NULL,
    name text NOT NULL,
    "displayName" text NOT NULL,
    provider text NOT NULL,
    description text,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.llm_master OWNER TO postgres;

--
-- Name: menus; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.menus (
    id text NOT NULL,
    name text NOT NULL,
    "displayName" text NOT NULL,
    route text,
    icon text,
    "parentId" text,
    "order" integer DEFAULT 0 NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.menus OWNER TO postgres;

--
-- Name: permissions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.permissions (
    id text NOT NULL,
    name text NOT NULL,
    description text,
    resource text NOT NULL,
    action text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.permissions OWNER TO postgres;

--
-- Name: role_permissions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.role_permissions (
    "permissionId" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    id uuid NOT NULL,
    "roleId" uuid NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.role_permissions OWNER TO postgres;

--
-- Name: roles; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.roles (
    name text NOT NULL,
    description text,
    "isSystem" boolean DEFAULT false NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    id uuid NOT NULL,
    "tenantId" uuid NOT NULL
);


ALTER TABLE public.roles OWNER TO postgres;

--
-- Name: sessions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.sessions (
    id text NOT NULL,
    token text NOT NULL,
    "refreshToken" text,
    status public."SessionStatus" DEFAULT 'ACTIVE'::public."SessionStatus" NOT NULL,
    "ipAddress" text,
    "userAgent" text,
    "expiresAt" timestamp(3) without time zone NOT NULL,
    "revokedAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "adminUserId" uuid,
    "tenantUserId" text
);


ALTER TABLE public.sessions OWNER TO postgres;

--
-- Name: subscription_plans; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.subscription_plans (
    id text NOT NULL,
    name text NOT NULL,
    "displayName" text NOT NULL,
    description text,
    price numeric(10,2) NOT NULL,
    currency text DEFAULT 'USD'::text NOT NULL,
    "interval" text DEFAULT 'monthly'::text NOT NULL,
    features jsonb,
    "maxUsers" integer DEFAULT '-1'::integer NOT NULL,
    "maxStorage" integer DEFAULT '-1'::integer NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "allowedAiModels" jsonb,
    "analyticsLevel" text DEFAULT 'None'::text NOT NULL,
    "apiAccess" boolean DEFAULT false NOT NULL,
    compliance boolean DEFAULT false NOT NULL,
    "customBranding" text DEFAULT 'None'::text NOT NULL,
    "customDomain" boolean DEFAULT false NOT NULL,
    "customIntegrations" boolean DEFAULT false NOT NULL,
    "isPublic" boolean DEFAULT true NOT NULL,
    "maxApiCallsPerMonth" integer DEFAULT '-1'::integer NOT NULL,
    "maxConversationsPerMonth" integer DEFAULT '-1'::integer NOT NULL,
    "maxDocuments" integer DEFAULT '-1'::integer NOT NULL,
    "maxMessagesPerConversation" integer DEFAULT '-1'::integer NOT NULL,
    sla boolean DEFAULT false NOT NULL,
    sso boolean DEFAULT false NOT NULL,
    webhooks boolean DEFAULT false NOT NULL,
    "yearlyPrice" numeric(10,2),
    "tenantId" uuid
);


ALTER TABLE public.subscription_plans OWNER TO postgres;

--
-- Name: tenant_subscriptions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tenant_subscriptions (
    "planId" text NOT NULL,
    status public."SubscriptionStatus" DEFAULT 'TRIAL'::public."SubscriptionStatus" NOT NULL,
    "currentPeriodStart" timestamp(3) without time zone NOT NULL,
    "currentPeriodEnd" timestamp(3) without time zone NOT NULL,
    "cancelAtPeriodEnd" boolean DEFAULT false NOT NULL,
    "cancelledAt" timestamp(3) without time zone,
    "trialEndsAt" timestamp(3) without time zone,
    "stripeCustomerId" text,
    "stripeSubscriptionId" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    id uuid NOT NULL,
    "tenantId" uuid NOT NULL
);


ALTER TABLE public.tenant_subscriptions OWNER TO postgres;

--
-- Name: tenant_users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tenant_users (
    "joinedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL,
    id text NOT NULL,
    "tenantId" uuid NOT NULL,
    avatar text,
    bio text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    department text,
    designation text,
    email text NOT NULL,
    "emailVerified" boolean DEFAULT false NOT NULL,
    "emailVerifiedAt" timestamp(3) without time zone,
    "lastLoginAt" timestamp(3) without time zone,
    name text,
    password text NOT NULL,
    phone text,
    settings jsonb,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.tenant_users OWNER TO postgres;

--
-- Name: tenants; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tenants (
    name text NOT NULL,
    slug text NOT NULL,
    subdomain text,
    domain text,
    logo text,
    settings jsonb,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    id uuid NOT NULL
);


ALTER TABLE public.tenants OWNER TO postgres;

--
-- Name: user_roles; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_roles (
    id uuid NOT NULL,
    "tenantUserId" text NOT NULL,
    "roleId" uuid NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.user_roles OWNER TO postgres;

--
-- Data for Name: _prisma_migrations; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public._prisma_migrations (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) FROM stdin;
0c2b9288-f5ef-4f65-b499-47d6d44ebd99	1195265eae320f1b794eb511dac06bacdaf2874971874707ac82d69ebad0d57e	2026-02-04 14:47:59.56422+05:30	20260115051634_init_multi_tenant	\N	\N	2026-02-04 14:47:59.460575+05:30	1
558c009d-c304-45b4-bbc3-b1439dc4f09f	fd992e45a1e59463a7b20f0de148c15b02157db89ce6fbacb6efeb5907f46574	2026-02-04 14:47:59.60953+05:30	20260115052428_remove_chat_models	\N	\N	2026-02-04 14:47:59.567462+05:30	1
35c70c17-43e6-48d8-aecb-f2600d48c359	324db76241ca2b26a0cb58bc8b94edd481ea93bd699d3c2c84955bd79d4ed6d8	2026-02-04 14:47:59.630894+05:30	20260128055709_update_plan_model_v2	\N	\N	2026-02-04 14:47:59.611545+05:30	1
a98ae011-d8b4-421a-9162-8e2cdfb8431a	4e253e4716e11df00ae6231e012ecb38cd8592af03789be853000902f374048c	2026-02-04 14:47:59.643885+05:30	20260128092400_add_llm_master	\N	\N	2026-02-04 14:47:59.632768+05:30	1
9c170be2-ec03-413e-9f89-214a6c3931cb	2f7202b842bcd68a181d74bda77e7a50b66210b4bed548a1a2cb99f97fa9fcc8	2026-02-04 14:47:59.660838+05:30	20260128093314_add_menu_master	\N	\N	2026-02-04 14:47:59.647868+05:30	1
c4761adc-1278-41e1-8319-8a04f880d096	9ab142c71457f78a2a5fbb42da663b398fc65ca7aab20debd8c46972953cb119	2026-02-04 14:47:59.67274+05:30	20260128124739_add_tenant_id_to_plan	\N	\N	2026-02-04 14:47:59.662638+05:30	1
b051d30b-5595-486d-9b1f-a80df1251e71	97d4324e5b7b2f536fabf398df132b573cf18c9b31f628eac20cec9d51ba2439	2026-02-04 14:47:59.68902+05:30	20260203072522_add_admin_user_model	\N	\N	2026-02-04 14:47:59.674513+05:30	1
e6882037-ff48-4662-905d-690e13bb4e53	73a2eaf2f48e0019fb0faf3e60e68ea3d2d8bff0e4fe492c5bcbdcf6534612c9	2026-02-04 14:50:07.841336+05:30	20260204092007_sync_schema_changes	\N	\N	2026-02-04 14:50:07.781902+05:30	1
\.


--
-- Data for Name: admin_users; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.admin_users (id, permissions, "lastLoginAt", "createdAt", "updatedAt", avatar, "backendRoleId", bio, department, designation, email, "isActive", name, password, phone) FROM stdin;
de556b75-08ad-4274-8a83-4d8142302fbb	\N	2026-02-04 09:21:55.137	2026-02-04 09:20:14.255	2026-02-04 09:21:55.138	\N	8b221c4e-bd0f-4e56-9983-4c6780980caa	\N	\N	\N	admin@platform.com	t	Platform Administrator	$2a$12$xf.bsiwngQRhnd4r7HZNlu9yXBunMfDU.vofCunZaJGw19dVr5lZu	\N
\.


--
-- Data for Name: audit_logs; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.audit_logs (action, resource, "resourceId", details, "ipAddress", "userAgent", "createdAt", id, "tenantId", "adminUserId", "tenantUserId") FROM stdin;
\.


--
-- Data for Name: backend_role_permissions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.backend_role_permissions (id, "backendRoleId", "permissionId", "createdAt") FROM stdin;
\.


--
-- Data for Name: backend_roles; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.backend_roles (id, name, description, "isSystem", "createdAt", "updatedAt") FROM stdin;
8b221c4e-bd0f-4e56-9983-4c6780980caa	SUPER_ADMIN	Full platform access	t	2026-02-04 09:20:13.92	2026-02-04 09:20:13.92
148693af-7bdb-4f3e-97ea-fe1ad707124f	ADMIN	Platform administration	t	2026-02-04 09:20:13.924	2026-02-04 09:20:13.924
b539f8e4-b0b9-4733-9ad2-c7293c51bd58	SUPPORT	Technical support	t	2026-02-04 09:20:13.926	2026-02-04 09:20:13.926
e31458f1-dafc-4a1f-a1b9-e388692a2154	FINANCE	Billing and financial management	t	2026-02-04 09:20:13.929	2026-02-04 09:20:13.929
2774b1f7-cc4a-4129-9a87-f0994c1e00f9	SECURITY	Security and audit access	t	2026-02-04 09:20:13.931	2026-02-04 09:20:13.931
\.


--
-- Data for Name: invitations; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.invitations (email, "invitedBy", token, status, "expiresAt", "acceptedAt", "createdAt", "updatedAt", id, "tenantId", "roleId", "backendRoleId") FROM stdin;
\.


--
-- Data for Name: llm_master; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.llm_master (id, name, "displayName", provider, description, "isActive", "createdAt", "updatedAt") FROM stdin;
8963422e-47c8-4357-b750-bafd6fcd0634	gpt-3.5-turbo	GPT-3.5 Turbo	OpenAI	Fast and efficient model for most tasks	t	2026-02-04 09:20:13.67	2026-02-04 09:20:13.67
853efb1a-c1c8-4393-96cb-4719184d8c65	gpt-4	GPT-4	OpenAI	Most capable GPT model for complex tasks	t	2026-02-04 09:20:13.683	2026-02-04 09:20:13.683
5be7e892-3d5f-42c8-80c0-e9851a0ac1b0	gpt-4-turbo	GPT-4 Turbo	OpenAI	Faster GPT-4 with improved performance	t	2026-02-04 09:20:13.688	2026-02-04 09:20:13.688
a7c76eeb-9d16-437a-8018-a6c8961ffe1d	claude-3-opus	Claude 3 Opus	Anthropic	Most capable Claude model	t	2026-02-04 09:20:13.692	2026-02-04 09:20:13.692
099db3bb-403d-463a-9887-8dfb4ddb4678	claude-3-sonnet	Claude 3 Sonnet	Anthropic	Balanced performance and speed	t	2026-02-04 09:20:13.694	2026-02-04 09:20:13.694
5f848c46-1ddf-441b-9f8b-2213a63a3b88	gemini-pro	Gemini Pro	Google	Google's advanced AI model	t	2026-02-04 09:20:13.698	2026-02-04 09:20:13.698
\.


--
-- Data for Name: menus; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.menus (id, name, "displayName", route, icon, "parentId", "order", "isActive", "createdAt", "updatedAt") FROM stdin;
e26bbe62-9c6d-40ca-a390-2217bd39108f	dashboard	Dashboard	/dashboard	dashboard	\N	1	t	2026-02-04 09:20:13.702	2026-02-04 09:20:13.702
827bfefb-16d4-47ff-9494-1d3b6d887497	settings	Settings	\N	settings	\N	10	t	2026-02-04 09:20:13.714	2026-02-04 09:20:13.714
384d88e6-8f95-4cc0-8c70-b83aac4204d9	tenants	Tenants	/tenants	business	\N	2	t	2026-02-04 09:20:13.722	2026-02-04 09:20:13.722
45d4931b-023d-46c8-809a-b3b672cc3a11	plans	Plans	/plan	card_membership	\N	3	t	2026-02-04 09:20:13.73	2026-02-04 09:20:13.73
25b848e2-da69-4b7b-82b9-fe53d4694c65	llm	LLM	/llm	smart_toy	\N	4	t	2026-02-04 09:20:13.735	2026-02-04 09:20:13.735
844e056d-b04c-48ae-8cb7-9e9bff424f4c	user-settings	User Settings	/user-settings	person	827bfefb-16d4-47ff-9494-1d3b6d887497	1	t	2026-02-04 09:20:13.742	2026-02-04 09:20:13.742
230a3086-cc31-4af7-8a13-45a52dae1e24	change-password	Change Password	/change-password	lock	827bfefb-16d4-47ff-9494-1d3b6d887497	2	t	2026-02-04 09:20:13.748	2026-02-04 09:20:13.748
f668a29d-ef79-4d7f-bf48-c0de520bbf7d	users	Users	/users	people	827bfefb-16d4-47ff-9494-1d3b6d887497	3	t	2026-02-04 09:20:13.754	2026-02-04 09:20:13.754
6f97bbaa-d008-4e8b-8500-31e22392709c	roles	Tenant Roles	/roles	security	827bfefb-16d4-47ff-9494-1d3b6d887497	4	t	2026-02-04 09:20:13.761	2026-02-04 09:20:13.761
8de0615e-4b2d-43d7-86de-a6530b32ca1f	backend-roles	Backend Roles	/backend-roles	admin_panel_settings	827bfefb-16d4-47ff-9494-1d3b6d887497	5	t	2026-02-04 09:20:13.768	2026-02-04 09:20:13.768
016ababf-f0ae-4e82-b2de-1b4fb6f02849	client	Client	/client	person_add	\N	6	t	2026-02-04 09:20:13.773	2026-02-04 09:20:13.773
43c522dd-397b-4f46-8efd-74333484a3b9	menu	Menu	/menu	menu	827bfefb-16d4-47ff-9494-1d3b6d887497	6	t	2026-02-04 09:20:13.78	2026-02-04 09:20:13.78
9ce059c0-591e-4b58-b290-50fc90c6be9a	client-menu	Client Menu	/client-menu	restaurant_menu	827bfefb-16d4-47ff-9494-1d3b6d887497	7	t	2026-02-04 09:20:13.786	2026-02-04 09:20:13.786
64af3786-1b54-4ce5-b2c6-ccececcec7cb	company	Company Settings	/company	business	827bfefb-16d4-47ff-9494-1d3b6d887497	8	t	2026-02-04 09:20:13.792	2026-02-04 09:20:13.792
\.


--
-- Data for Name: permissions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.permissions (id, name, description, resource, action, "createdAt") FROM stdin;
c741aba1-04ef-4e4c-8688-e6096ded3e4f	dashboard.view	View dashboard	dashboard	view	2026-02-04 09:20:13.826
158c37e2-970f-4489-9012-976538c72b65	tenant.view	View tenants	tenant	view	2026-02-04 09:20:13.831
29b21007-a4ea-4a05-a7ab-49fe22731540	tenant.create	Create tenants	tenant	create	2026-02-04 09:20:13.834
1806ae81-c708-4646-bbb9-1de5d0e69667	tenant.edit	Edit tenants	tenant	edit	2026-02-04 09:20:13.838
8985a57f-6cee-4f24-9ae4-d5a6f3b52f2c	tenant.delete	Delete tenants	tenant	delete	2026-02-04 09:20:13.841
9c9f3cee-fa90-422e-88c3-c1c36325dd88	user.view	View users	user	view	2026-02-04 09:20:13.843
313a9235-ce4d-4ee0-8ac0-57a1bff22038	user.create	Add/Invite users	user	create	2026-02-04 09:20:13.845
24018df3-88e5-46bf-bbb1-3e71d823116a	user.edit	Edit users	user	edit	2026-02-04 09:20:13.849
713965ca-d773-4d84-ab02-eed2c5d3a2c6	user.delete	Remove users	user	delete	2026-02-04 09:20:13.851
2ebcb828-2b17-4c13-9d41-5a6121c87ec7	role.view	View roles	role	view	2026-02-04 09:20:13.854
4601672c-05d3-4aef-87eb-8ddab8c7bb2f	role.create	Create roles	role	create	2026-02-04 09:20:13.858
c2943368-427c-423f-b4dd-41134af0f496	role.edit	Edit roles	role	edit	2026-02-04 09:20:13.86
732af8c1-92c1-4a4b-87bc-638e4b9ee498	role.delete	Delete roles	role	delete	2026-02-04 09:20:13.863
c333b6a4-b6e8-4c23-a58c-5a3477b19f4f	plan.view	View plans	plan	view	2026-02-04 09:20:13.865
ec77b48a-3362-4c92-893b-b55288925cd6	plan.create	Create plans	plan	create	2026-02-04 09:20:13.869
ec70c173-703f-4a11-a42c-2eeff3fdd28d	plan.edit	Edit plans	plan	edit	2026-02-04 09:20:13.872
169644ca-092d-43de-a233-02add179c276	plan.delete	Delete plans	plan	delete	2026-02-04 09:20:13.874
3b8be4e0-73bc-4627-b1ef-70bb3f761cad	llm.view	View LLMs	llm	view	2026-02-04 09:20:13.878
2d1a5926-3790-4ff8-a0fc-8e6f013ce007	llm.create	Create LLMs	llm	create	2026-02-04 09:20:13.881
8d0f1ff9-5ceb-4506-a779-98e3e265f127	llm.edit	Edit LLMs	llm	edit	2026-02-04 09:20:13.883
cb38252c-387b-4778-9e0a-2d0f0ead46a8	llm.delete	Delete LLMs	llm	delete	2026-02-04 09:20:13.885
fac2a483-ba1d-420b-8fa8-76cf4e593f26	menu.view	View menus	menu	view	2026-02-04 09:20:13.889
9016913f-3e54-423a-93bb-3ab4a84e01cc	menu.create	Create menus	menu	create	2026-02-04 09:20:13.892
d692e85b-53ea-48b5-91fc-77df11faeba4	menu.edit	Edit menus	menu	edit	2026-02-04 09:20:13.894
7e6a1196-f9bf-4126-be66-a0f1aeb5640b	menu.delete	Delete menus	menu	delete	2026-02-04 09:20:13.898
112c7e92-825f-4b54-a14a-40df1b547094	settings.view	View settings	settings	view	2026-02-04 09:20:13.9
a5ae0876-f98b-4a62-808a-824c0a83de20	settings.edit	Edit settings	settings	edit	2026-02-04 09:20:13.902
2c681149-5182-4f3c-bfa4-f4a41b8756a2	billing.view	View billing	billing	view	2026-02-04 09:20:13.904
b1f89e0d-1a8e-422d-95eb-e9f49118a5de	billing.edit	Edit billing	billing	edit	2026-02-04 09:20:13.907
267141aa-fd41-414e-82cb-6f8699d8d4cc	billing.manage	Manage subscriptions	billing	manage	2026-02-04 09:20:13.909
8eb4c32d-f3ec-4c9f-9c04-4ea371c0ff19	chat.create	Create new chats	chat	create	2026-02-04 09:20:13.911
1622c8f4-53cb-44d5-a869-86f1c5550056	chat.view	View chats	chat	view	2026-02-04 09:20:13.913
2a353f2d-0a5a-454f-ba8b-85f45f10e4be	chat.edit	Edit chats	chat	edit	2026-02-04 09:20:13.915
bf4e6659-72d9-4f19-b73c-035d20250a19	chat.delete	Delete chats	chat	delete	2026-02-04 09:20:13.918
\.


--
-- Data for Name: role_permissions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.role_permissions ("permissionId", "createdAt", id, "roleId", "updatedAt") FROM stdin;
\.


--
-- Data for Name: roles; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.roles (name, description, "isSystem", "createdAt", "updatedAt", id, "tenantId") FROM stdin;
\.


--
-- Data for Name: sessions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.sessions (id, token, "refreshToken", status, "ipAddress", "userAgent", "expiresAt", "revokedAt", "createdAt", "updatedAt", "adminUserId", "tenantUserId") FROM stdin;
02d05add-5d67-4b9c-824d-1030023c6d6b	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImRlNTU2Yjc1LTA4YWQtNDI3NC04YTgzLTRkODE0MjMwMmZiYiIsImVtYWlsIjoiYWRtaW5AcGxhdGZvcm0uY29tIiwidGVuYW50SWQiOiIiLCJyb2xlSWRzIjpbXSwiaXNBZG1pbiI6dHJ1ZSwiaWF0IjoxNzcwMTk2ODM1LCJleHAiOjE3NzI3ODg4MzV9.WhtqgNCQcP99tz_3auKDGaQtWuIabBC01ocNsCdWTpE	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImRlNTU2Yjc1LTA4YWQtNDI3NC04YTgzLTRkODE0MjMwMmZiYiIsImVtYWlsIjoiYWRtaW5AcGxhdGZvcm0uY29tIiwidGVuYW50SWQiOiIiLCJyb2xlSWRzIjpbXSwiaXNBZG1pbiI6dHJ1ZSwiaWF0IjoxNzcwMTk2ODM1LCJleHAiOjE3NzI3ODg4MzV9.WhtqgNCQcP99tz_3auKDGaQtWuIabBC01ocNsCdWTpE	ACTIVE	\N	\N	2026-03-06 09:20:35.589	\N	2026-02-04 09:20:35.59	2026-02-04 09:20:35.59	de556b75-08ad-4274-8a83-4d8142302fbb	\N
\.


--
-- Data for Name: subscription_plans; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.subscription_plans (id, name, "displayName", description, price, currency, "interval", features, "maxUsers", "maxStorage", "isActive", "createdAt", "updatedAt", "allowedAiModels", "analyticsLevel", "apiAccess", compliance, "customBranding", "customDomain", "customIntegrations", "isPublic", "maxApiCallsPerMonth", "maxConversationsPerMonth", "maxDocuments", "maxMessagesPerConversation", sla, sso, webhooks, "yearlyPrice", "tenantId") FROM stdin;
3063ce0a-b31c-4caf-93f3-4902de326f47	free	Free Plan	Perfect for getting started	0.00	USD	monthly	\N	1	100	t	2026-02-04 09:20:13.799	2026-02-04 09:20:13.799	["GPT-3.5"]	None	f	f	None	f	f	t	-1	10	-1	50	f	f	f	\N	\N
60a26d14-9e87-4b6c-8f4d-c8e533ece57d	basic	Basic Plan	For small teams	9.99	USD	monthly	\N	5	1000	t	2026-02-04 09:20:13.806	2026-02-04 09:20:13.806	["GPT-3.5", "GPT-4"]	Basic	f	f	None	f	f	t	-1	100	-1	500	f	f	f	\N	\N
7e828140-63f3-45c7-8851-19cae840da0c	professional	Professional Plan	For growing businesses	29.99	USD	monthly	\N	25	10000	t	2026-02-04 09:20:13.812	2026-02-04 09:20:13.812	["All"]	Advanced	t	f	None	f	t	t	-1	-1	-1	-1	f	f	f	\N	\N
5ada6987-c21e-406c-ae2e-56953e519a88	enterprise	Enterprise Plan	For large organizations	99.99	USD	monthly	\N	-1	-1	t	2026-02-04 09:20:13.82	2026-02-04 09:20:13.82	["All"]	Advanced	t	f	Full	t	t	t	-1	-1	-1	-1	f	t	f	\N	\N
\.


--
-- Data for Name: tenant_subscriptions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.tenant_subscriptions ("planId", status, "currentPeriodStart", "currentPeriodEnd", "cancelAtPeriodEnd", "cancelledAt", "trialEndsAt", "stripeCustomerId", "stripeSubscriptionId", "createdAt", "updatedAt", id, "tenantId") FROM stdin;
\.


--
-- Data for Name: tenant_users; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.tenant_users ("joinedAt", "isActive", id, "tenantId", avatar, bio, "createdAt", department, designation, email, "emailVerified", "emailVerifiedAt", "lastLoginAt", name, password, phone, settings, "updatedAt") FROM stdin;
\.


--
-- Data for Name: tenants; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.tenants (name, slug, subdomain, domain, logo, settings, "isActive", "createdAt", "updatedAt", id) FROM stdin;
\.


--
-- Data for Name: user_roles; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.user_roles (id, "tenantUserId", "roleId", "createdAt", "updatedAt") FROM stdin;
\.


--
-- Name: _prisma_migrations _prisma_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public._prisma_migrations
    ADD CONSTRAINT _prisma_migrations_pkey PRIMARY KEY (id);


--
-- Name: admin_users admin_users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.admin_users
    ADD CONSTRAINT admin_users_pkey PRIMARY KEY (id);


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- Name: backend_role_permissions backend_role_permissions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.backend_role_permissions
    ADD CONSTRAINT backend_role_permissions_pkey PRIMARY KEY (id);


--
-- Name: backend_roles backend_roles_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.backend_roles
    ADD CONSTRAINT backend_roles_pkey PRIMARY KEY (id);


--
-- Name: invitations invitations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.invitations
    ADD CONSTRAINT invitations_pkey PRIMARY KEY (id);


--
-- Name: llm_master llm_master_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.llm_master
    ADD CONSTRAINT llm_master_pkey PRIMARY KEY (id);


--
-- Name: menus menus_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.menus
    ADD CONSTRAINT menus_pkey PRIMARY KEY (id);


--
-- Name: permissions permissions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.permissions
    ADD CONSTRAINT permissions_pkey PRIMARY KEY (id);


--
-- Name: role_permissions role_permissions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.role_permissions
    ADD CONSTRAINT role_permissions_pkey PRIMARY KEY (id);


--
-- Name: roles roles_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_pkey PRIMARY KEY (id);


--
-- Name: sessions sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_pkey PRIMARY KEY (id);


--
-- Name: subscription_plans subscription_plans_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.subscription_plans
    ADD CONSTRAINT subscription_plans_pkey PRIMARY KEY (id);


--
-- Name: tenant_subscriptions tenant_subscriptions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_subscriptions
    ADD CONSTRAINT tenant_subscriptions_pkey PRIMARY KEY (id);


--
-- Name: tenant_users tenant_users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_users
    ADD CONSTRAINT tenant_users_pkey PRIMARY KEY (id);


--
-- Name: tenants tenants_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenants
    ADD CONSTRAINT tenants_pkey PRIMARY KEY (id);


--
-- Name: user_roles user_roles_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_pkey PRIMARY KEY (id);


--
-- Name: admin_users_backendRoleId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "admin_users_backendRoleId_idx" ON public.admin_users USING btree ("backendRoleId");


--
-- Name: admin_users_email_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX admin_users_email_idx ON public.admin_users USING btree (email);


--
-- Name: admin_users_email_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX admin_users_email_key ON public.admin_users USING btree (email);


--
-- Name: audit_logs_action_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX audit_logs_action_idx ON public.audit_logs USING btree (action);


--
-- Name: audit_logs_adminUserId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "audit_logs_adminUserId_idx" ON public.audit_logs USING btree ("adminUserId");


--
-- Name: audit_logs_createdAt_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "audit_logs_createdAt_idx" ON public.audit_logs USING btree ("createdAt");


--
-- Name: audit_logs_resource_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX audit_logs_resource_idx ON public.audit_logs USING btree (resource);


--
-- Name: audit_logs_tenantId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "audit_logs_tenantId_idx" ON public.audit_logs USING btree ("tenantId");


--
-- Name: audit_logs_tenantUserId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "audit_logs_tenantUserId_idx" ON public.audit_logs USING btree ("tenantUserId");


--
-- Name: backend_role_permissions_backendRoleId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "backend_role_permissions_backendRoleId_idx" ON public.backend_role_permissions USING btree ("backendRoleId");


--
-- Name: backend_role_permissions_backendRoleId_permissionId_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX "backend_role_permissions_backendRoleId_permissionId_key" ON public.backend_role_permissions USING btree ("backendRoleId", "permissionId");


--
-- Name: backend_role_permissions_permissionId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "backend_role_permissions_permissionId_idx" ON public.backend_role_permissions USING btree ("permissionId");


--
-- Name: backend_roles_name_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX backend_roles_name_key ON public.backend_roles USING btree (name);


--
-- Name: invitations_email_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX invitations_email_idx ON public.invitations USING btree (email);


--
-- Name: invitations_status_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX invitations_status_idx ON public.invitations USING btree (status);


--
-- Name: invitations_tenantId_email_status_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX "invitations_tenantId_email_status_key" ON public.invitations USING btree ("tenantId", email, status);


--
-- Name: invitations_tenantId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "invitations_tenantId_idx" ON public.invitations USING btree ("tenantId");


--
-- Name: invitations_token_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX invitations_token_idx ON public.invitations USING btree (token);


--
-- Name: invitations_token_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX invitations_token_key ON public.invitations USING btree (token);


--
-- Name: llm_master_name_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX llm_master_name_key ON public.llm_master USING btree (name);


--
-- Name: menus_name_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX menus_name_key ON public.menus USING btree (name);


--
-- Name: menus_order_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX menus_order_idx ON public.menus USING btree ("order");


--
-- Name: menus_parentId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "menus_parentId_idx" ON public.menus USING btree ("parentId");


--
-- Name: permissions_name_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX permissions_name_key ON public.permissions USING btree (name);


--
-- Name: permissions_resource_action_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX permissions_resource_action_idx ON public.permissions USING btree (resource, action);


--
-- Name: role_permissions_permissionId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "role_permissions_permissionId_idx" ON public.role_permissions USING btree ("permissionId");


--
-- Name: role_permissions_roleId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "role_permissions_roleId_idx" ON public.role_permissions USING btree ("roleId");


--
-- Name: role_permissions_roleId_permissionId_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX "role_permissions_roleId_permissionId_key" ON public.role_permissions USING btree ("roleId", "permissionId");


--
-- Name: roles_tenantId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "roles_tenantId_idx" ON public.roles USING btree ("tenantId");


--
-- Name: roles_tenantId_name_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX "roles_tenantId_name_key" ON public.roles USING btree ("tenantId", name);


--
-- Name: sessions_adminUserId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "sessions_adminUserId_idx" ON public.sessions USING btree ("adminUserId");


--
-- Name: sessions_expiresAt_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "sessions_expiresAt_idx" ON public.sessions USING btree ("expiresAt");


--
-- Name: sessions_refreshToken_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX "sessions_refreshToken_key" ON public.sessions USING btree ("refreshToken");


--
-- Name: sessions_status_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX sessions_status_idx ON public.sessions USING btree (status);


--
-- Name: sessions_tenantUserId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "sessions_tenantUserId_idx" ON public.sessions USING btree ("tenantUserId");


--
-- Name: sessions_token_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX sessions_token_idx ON public.sessions USING btree (token);


--
-- Name: sessions_token_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX sessions_token_key ON public.sessions USING btree (token);


--
-- Name: subscription_plans_name_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX subscription_plans_name_key ON public.subscription_plans USING btree (name);


--
-- Name: subscription_plans_tenantId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "subscription_plans_tenantId_idx" ON public.subscription_plans USING btree ("tenantId");


--
-- Name: tenant_subscriptions_status_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX tenant_subscriptions_status_idx ON public.tenant_subscriptions USING btree (status);


--
-- Name: tenant_subscriptions_stripeCustomerId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "tenant_subscriptions_stripeCustomerId_idx" ON public.tenant_subscriptions USING btree ("stripeCustomerId");


--
-- Name: tenant_subscriptions_stripeCustomerId_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX "tenant_subscriptions_stripeCustomerId_key" ON public.tenant_subscriptions USING btree ("stripeCustomerId");


--
-- Name: tenant_subscriptions_stripeSubscriptionId_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX "tenant_subscriptions_stripeSubscriptionId_key" ON public.tenant_subscriptions USING btree ("stripeSubscriptionId");


--
-- Name: tenant_subscriptions_tenantId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "tenant_subscriptions_tenantId_idx" ON public.tenant_subscriptions USING btree ("tenantId");


--
-- Name: tenant_users_email_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX tenant_users_email_idx ON public.tenant_users USING btree (email);


--
-- Name: tenant_users_email_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX tenant_users_email_key ON public.tenant_users USING btree (email);


--
-- Name: tenant_users_isActive_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "tenant_users_isActive_idx" ON public.tenant_users USING btree ("isActive");


--
-- Name: tenant_users_tenantId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "tenant_users_tenantId_idx" ON public.tenant_users USING btree ("tenantId");


--
-- Name: tenants_domain_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX tenants_domain_key ON public.tenants USING btree (domain);


--
-- Name: tenants_isActive_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "tenants_isActive_idx" ON public.tenants USING btree ("isActive");


--
-- Name: tenants_slug_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX tenants_slug_idx ON public.tenants USING btree (slug);


--
-- Name: tenants_slug_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX tenants_slug_key ON public.tenants USING btree (slug);


--
-- Name: tenants_subdomain_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX tenants_subdomain_idx ON public.tenants USING btree (subdomain);


--
-- Name: tenants_subdomain_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX tenants_subdomain_key ON public.tenants USING btree (subdomain);


--
-- Name: user_roles_roleId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "user_roles_roleId_idx" ON public.user_roles USING btree ("roleId");


--
-- Name: user_roles_tenantUserId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "user_roles_tenantUserId_idx" ON public.user_roles USING btree ("tenantUserId");


--
-- Name: user_roles_tenantUserId_roleId_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX "user_roles_tenantUserId_roleId_key" ON public.user_roles USING btree ("tenantUserId", "roleId");


--
-- Name: admin_users admin_users_backendRoleId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.admin_users
    ADD CONSTRAINT "admin_users_backendRoleId_fkey" FOREIGN KEY ("backendRoleId") REFERENCES public.backend_roles(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: audit_logs audit_logs_adminUserId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT "audit_logs_adminUserId_fkey" FOREIGN KEY ("adminUserId") REFERENCES public.admin_users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: audit_logs audit_logs_tenantId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT "audit_logs_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES public.tenants(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: audit_logs audit_logs_tenantUserId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT "audit_logs_tenantUserId_fkey" FOREIGN KEY ("tenantUserId") REFERENCES public.tenant_users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: backend_role_permissions backend_role_permissions_backendRoleId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.backend_role_permissions
    ADD CONSTRAINT "backend_role_permissions_backendRoleId_fkey" FOREIGN KEY ("backendRoleId") REFERENCES public.backend_roles(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: backend_role_permissions backend_role_permissions_permissionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.backend_role_permissions
    ADD CONSTRAINT "backend_role_permissions_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES public.permissions(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: invitations invitations_backendRoleId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.invitations
    ADD CONSTRAINT "invitations_backendRoleId_fkey" FOREIGN KEY ("backendRoleId") REFERENCES public.backend_roles(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: invitations invitations_roleId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.invitations
    ADD CONSTRAINT "invitations_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES public.roles(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: invitations invitations_tenantId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.invitations
    ADD CONSTRAINT "invitations_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES public.tenants(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: menus menus_parentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.menus
    ADD CONSTRAINT "menus_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES public.menus(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: role_permissions role_permissions_permissionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.role_permissions
    ADD CONSTRAINT "role_permissions_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES public.permissions(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: role_permissions role_permissions_roleId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.role_permissions
    ADD CONSTRAINT "role_permissions_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES public.roles(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: roles roles_tenantId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT "roles_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES public.tenants(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: sessions sessions_adminUserId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT "sessions_adminUserId_fkey" FOREIGN KEY ("adminUserId") REFERENCES public.admin_users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: sessions sessions_tenantUserId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT "sessions_tenantUserId_fkey" FOREIGN KEY ("tenantUserId") REFERENCES public.tenant_users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: subscription_plans subscription_plans_tenantId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.subscription_plans
    ADD CONSTRAINT "subscription_plans_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES public.tenants(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: tenant_subscriptions tenant_subscriptions_planId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_subscriptions
    ADD CONSTRAINT "tenant_subscriptions_planId_fkey" FOREIGN KEY ("planId") REFERENCES public.subscription_plans(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: tenant_subscriptions tenant_subscriptions_tenantId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_subscriptions
    ADD CONSTRAINT "tenant_subscriptions_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES public.tenants(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: tenant_users tenant_users_tenantId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_users
    ADD CONSTRAINT "tenant_users_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES public.tenants(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: user_roles user_roles_roleId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT "user_roles_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES public.roles(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: user_roles user_roles_tenantUserId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT "user_roles_tenantUserId_fkey" FOREIGN KEY ("tenantUserId") REFERENCES public.tenant_users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: SCHEMA public; Type: ACL; Schema: -; Owner: postgres
--

REVOKE USAGE ON SCHEMA public FROM PUBLIC;


--
-- PostgreSQL database dump complete
--

\unrestrict cBWQ6i80ta3zxv8s1UcJL3h6WwXXKf2WiBKr4KNGdHuggRpa442LGk33zz0PJcg

