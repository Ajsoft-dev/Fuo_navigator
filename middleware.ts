import {NextRequest,NextResponse} from "next/server";
export const config={matcher:"/admin/:path*"};
export function middleware(req:NextRequest){
 const pw=process.env.ADMIN_PASSWORD;
 if(pw&&req.headers.get("authorization")==="Basic "+btoa("admin:"+pw))return NextResponse.next();
 return new NextResponse("Sign in required",{status:401,headers:{"WWW-Authenticate":"Basic"}});
}
