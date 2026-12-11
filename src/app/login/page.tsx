
import * as React from "react"
import { useNavigate, useLocation } from "react-router-dom"
import { Loader2, Lock, Mail, Eye, EyeOff, ShieldCheck } from "lucide-react"
import { authApi, usersApi, rolesApi } from "@/lib/api"
import { useAuth } from "@/hooks/use-auth"
import { extractPermissionNames } from "@/lib/rbac"
import { Button } from "@/components/ui/button"
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"

export default function LoginPage() {
    const navigate = useNavigate()
    const location = useLocation()
    const { login } = useAuth()
    const [isLoading, setIsLoading] = React.useState(false)
    const [showPassword, setShowPassword] = React.useState(false)
    const [formData, setFormData] = React.useState({
        username: "",
        password: "",
    })

    async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setIsLoading(true)

        try {
            const loginResponse = await authApi.login(formData)

            // Extract token
            const token = loginResponse.token || loginResponse.data?.token || loginResponse.accessToken || (typeof loginResponse === 'string' ? loginResponse : null)

            if (!token) {
                throw new Error("Invalid response from server. No token received.")
            }

            // Temporarily store token so subsequent apiClient calls include Authorization: Bearer <token>
            localStorage.setItem("tejco_auth_token", token)

            // Extract user and permissions directly from login response if available
            const loginUser = loginResponse.user || loginResponse.data?.user
            const loginPerms = loginResponse.permissions || loginResponse.data?.permissions

            // Fetch full user details by email if possible to enrich user profile
            let userData: any = loginUser ? { ...loginUser } : null
            try {
                const userRes = await usersApi.getByEmail(formData.username)
                const fullUser = userRes.data || userRes
                if (fullUser) {
                    userData = { ...(loginUser || {}), ...fullUser }
                }
            } catch (userErr) {
                console.warn("Could not fetch user details by email:", userErr)
            }

            // Extract roleId (from loginResponse, loginUser, or userData)
            const roleId = Number(loginResponse?.roleId ?? loginUser?.roleId ?? userData?.roleId ?? loginResponse?.data?.roleId ?? 1)

            // Resolve role name if not present in userData
            if (userData && !userData.role) {
                if (loginUser?.role) {
                    userData.role = loginUser.role
                } else {
                    try {
                        const roleRes: any = await rolesApi.getById(roleId)
                        const roleObj = roleRes?.data || roleRes
                        if (roleObj?.roleName) {
                            userData.role = roleObj.roleName
                        }
                    } catch {
                        userData.role = roleId === 1 ? "Administrator" : `Role-${roleId}`
                    }
                }
            }

            // Standardize full user identity attributes
            const userId = userData?.userId ?? userData?.id ?? loginUser?.userId ?? loginUser?.id ?? 1

            // Fetch full user profile from /api/User/GetById/{id}
            try {
                const userDetailRes: any = await usersApi.getById(String(userId))
                const fetchedUser = userDetailRes?.data || userDetailRes
                if (fetchedUser && typeof fetchedUser === "object") {
                    userData = { ...(userData || {}), ...fetchedUser }
                }
            } catch {
                // Ignore if user lacks Users.View permission; fallback to login payload
            }

            const fullName = (userData?.name || `${userData?.firstName || ""} ${userData?.lastName || ""}`.trim()) || userData?.username || formData.username
            const phone = userData?.phone || userData?.mobile || userData?.mobileNumber || ""

            userData = {
                ...(userData || {}),
                userId,
                id: userId,
                name: fullName,
                phone,
                mobile: phone,
                roleId,
                email: userData?.email || formData.username
            }

            // Extract permissions: prefer loginResponse.permissions, fallback to rolesApi.getRolePermissions
            let userPermissions: string[] = []
            if (loginPerms && Array.isArray(loginPerms) && loginPerms.length > 0) {
                userPermissions = extractPermissionNames(loginPerms)
            } else {
                try {
                    const permRes: any = await rolesApi.getRolePermissions(roleId)
                    const rawPerms = Array.isArray(permRes) ? permRes : permRes?.data || []
                    userPermissions = extractPermissionNames(rawPerms)
                } catch (permErr) {
                    console.error(`Failed to fetch permissions for roleId ${roleId}:`, permErr)
                }
            }

            // If user is Administrator (roleId 1) and no specific permissions returned, fallback to wildcard
            if (userPermissions.length === 0 && (roleId === 1 || userData?.role?.toLowerCase() === "administrator")) {
                userPermissions = ["*"]
            }

            // Update auth context state, storage, cookies, and activity timestamp
            login(token, userData, userPermissions)

            toast.success("Login successful! Welcome back.")
            // Redirect to the page the user originally tried to visit
            const from = (location.state as any)?.from?.pathname ?? "/"
            navigate(from, { replace: true })
        } catch (err: any) {
            const message = err.message || "Invalid username or password"
            toast.error(message)
        } finally {
            setIsLoading(false)
        }
    }

    const handleDevBypass = () => {
        setIsLoading(true)
        const mockToken = "dev-bypass-token"
        const mockUser = {
            userId: 1,
            id: 1,
            name: "Developer User",
            firstName: "Developer",
            lastName: "User",
            email: "dev@tejco.com",
            role: "Administrator",
            roleId: 1,
            permissions: ["*"],
            phone: "+91 98765 43210",
            mobile: "+91 98765 43210",
            company: "Tejco Group (Dev)",
            branch: "Mumbai HO",
            department: "IT Infrastructure",
            imageUrl: null,
            createdAt: new Date().toISOString()
        }
        login(mockToken, mockUser, ["*"])
        toast.success("Bypassed login (Dev Mode)")
        const from = (location.state as any)?.from?.pathname ?? "/"
        navigate(from, { replace: true })
        setIsLoading(false)
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4 dark:bg-slate-950">
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] rounded-full bg-primary/5 blur-[120px]" />
                <div className="absolute -bottom-[10%] -right-[10%] w-[40%] h-[40%] rounded-full bg-blue-500/5 blur-[120px]" />
            </div>

            <Card className="w-full max-w-md relative border-none shadow-2xl bg-white/80 backdrop-blur-xl dark:bg-slate-900/80">
                <CardHeader className="space-y-2 text-center pb-8">
                    <div className="flex justify-center mb-4">
                        <div className="p-3 rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
                            <ShieldCheck className="h-8 w-8" />
                        </div>
                    </div>
                    <CardTitle className="text-3xl font-bold tracking-tight">Tejco System</CardTitle>
                    <CardDescription className="text-base">
                        Enter your credentials to access your account
                    </CardDescription>
                </CardHeader>
                <form onSubmit={onSubmit}>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="username">Email or Username</Label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                <Input
                                    id="username"
                                    placeholder="name@tejco.com"
                                    type="text"
                                    autoCapitalize="none"
                                    autoComplete="email"
                                    autoCorrect="off"
                                    required
                                    className="pl-10 h-11 bg-white dark:bg-slate-950"
                                    value={formData.username}
                                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                                />
                            </div>
                        </div>
                        <div className="space-y-2 mb-8">
                            <div className="flex items-center justify-between">
                                <Label htmlFor="password">Password</Label>
                                <Button variant="link" className="px-0 font-normal text-xs text-muted-foreground hover:text-primary">
                                    Forgot password?
                                </Button>
                            </div>
                            <div className="relative">
                                <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                <Input
                                    id="password"
                                    placeholder="password"
                                    type={showPassword ? "text" : "password"}
                                    required
                                    className="pl-10 pr-10 h-11 bg-white dark:bg-slate-950"
                                    value={formData.password}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-3 text-muted-foreground hover:text-foreground transition-colors"
                                >
                                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>
                        </div>
                    </CardContent>
                    <CardFooter className="flex flex-col gap-4 pt-4">
                        <Button className="w-full h-11 text-base font-medium shadow-lg shadow-primary/20" type="submit" disabled={isLoading}>
                            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Sign In
                        </Button>
                        {import.meta.env.DEV && (
                            <Button
                                type="button"
                                variant="outline"
                                className="w-full h-11 text-base font-medium border-dashed border-primary/40 hover:border-primary hover:bg-primary/5 transition-all text-primary"
                                onClick={handleDevBypass}
                                disabled={isLoading}
                            >
                                Dev Mode: Bypass Login
                            </Button>
                        )}
                        <p className="text-center text-sm text-muted-foreground">
                            Don&apos;t have an account?{" "}
                            <Button variant="link" className="p-0 h-auto font-semibold text-primary">
                                Contact IT Dept
                            </Button>
                        </p>
                    </CardFooter>
                </form>
            </Card>
        </div>
    )
}
