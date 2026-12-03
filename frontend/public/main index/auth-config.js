// Use "standard" to restore browser-local sign-up and sign-in.
 const mode = "override";

//activate this when ready to launch via docker
// const mode = ""; 

// Demo only. This frontend file is readable by anyone who can load the site.
export const overrideAccount = mode === "override" ? {
    id: "attendme-demo-override",
    name: "YouKnowWho",
    email: "HuangIsBack@nvidia.com",
    password: "Haibo123",
} : null;
