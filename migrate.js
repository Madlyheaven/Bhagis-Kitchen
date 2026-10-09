/* eslint-disable @typescript-eslint/no-require-imports */

const fs = require('fs');
const path = require('path');

function migrateRoute(routePath) {
    const fullPath = path.join(__dirname, 'app', 'api', routePath, 'route.ts');
    if (!fs.existsSync(fullPath)) return;
    
    let content = fs.readFileSync(fullPath, 'utf8');

    // 1. Remove next/server imports
    content = content.replace(/import\s+{([^}]*)}\s+from\s+['"]next\/server['"];?\n?/g, () => {
        // If there were other things, we might need them, but it's usually just NextRequest, NextResponse
        return '';
    });

    // 2. Replace NextRequest with Request in types (if any)
    content = content.replace(/NextRequest/g, 'Request');
    
    // 3. Replace NextResponse.json with Response.json
    content = content.replace(/NextResponse\.json/g, 'Response.json');
    content = content.replace(/NextResponse\.redirect/g, 'Response.redirect');
    content = content.replace(/new NextResponse/g, 'new Response');

    // 4. Transform handlers
    const methods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'];
    methods.forEach(method => {
        const regex = new RegExp(`export\\s+async\\s+function\\s+${method}\\s*\\(\\s*req(?:\\s*:\\s*Request)?\\s*(?:,\\s*\\{\\s*params\\s*\\}\\s*:\\s*\\{\\s*params\\s*:\\s*[^}]+\\}\\s*)?\\)\\s*\\{`, 'g');
        content = content.replace(regex, (match) => {
            const hasParams = match.includes('params');
            const paramsStr = hasParams ? 'const params = context.params;' : '';
            return `export const onRequest${method.charAt(0) + method.slice(1).toLowerCase()} = async (context: any) => {\n  const req = context.request;\n  ${paramsStr}`;
        });
    });

    // 5. Fix DB binding (req as any).cf?.env?.DB
    content = content.replace(/const\s+d1\s*=\s*\(req\s+as\s+any\)\.cf\?\.env\?\.DB\s+as\s+any\s*\|\s*undefined;/g, 'const d1 = context.env.DB;');
    content = content.replace(/const\s+d1\s*=\s*\(req\s+as\s+any\)\.cf\?\.env\?\.DB\s+as\s+any;/g, 'const d1 = context.env.DB;');
    content = content.replace(/const\s+d1\s*=\s*req\.cf\?\.env\?\.DB\s+as\s+any;/g, 'const d1 = context.env.DB;');

    // 6. Fix @/ imports to use relative paths
    // Calculate depth: routePath is something like 'orders/create'
    const depth = routePath.split(/[\\/]/).length;
    // functions/api/orders/create.ts -> from this file to root is depth + 2 ('functions' + 'api')
    const relativePrefix = '../'.repeat(depth + 1); // e.g. ../../
    content = content.replace(/@\//g, relativePrefix);

    // Ensure directory exists
    const destDir = path.join(__dirname, 'functions', 'api', path.dirname(routePath));
    fs.mkdirSync(destDir, { recursive: true });

    // Write file
    const destFile = path.join(__dirname, 'functions', 'api', routePath + '.ts');
    fs.writeFileSync(destFile, content);
    console.log(`Migrated ${routePath}`);
}

const routes = [
    'orders',
    'orders/create',
    'orders/verify',
    'orders/[id]',
    'orders/[id]/track',
    'reels',
    'reviews',
    'upload',
    'users',
    'webhooks/razorpay',
    'webhooks/shiprocket'
];

routes.forEach(migrateRoute);
