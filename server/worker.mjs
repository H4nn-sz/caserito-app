// Entrada para Cloudflare Workers. La configuración está en wrangler.toml y las claves van como secretos.
import { atender } from './nucleo.mjs';

export default { fetch: atender };
