import permissionService from '../src/services/permission.service';

async function main() {
    const result = await permissionService.syncFromBackendMenus();
    console.log(JSON.stringify(result, null, 2));
}

main()
    .catch(console.error);
