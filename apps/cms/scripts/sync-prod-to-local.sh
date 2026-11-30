#!/usr/bin/env bash
# An unrestricted Strapi content export would include private consultant transcripts.
# Stop before accessing credentials, creating any archive, or changing the local DB.
set -eu
echo 'Полный экспорт в разработку отключён. Для переноса опубликованного контента используйте npm run sync:prod-api-to-local из apps/cms.' >&2
exit 1
