################################################################################
## GitLab Pages Configuration
################################################################################

# Включить GitLab Pages на отдельном порту
pages_external_url 'http://91.228.224.121:8092'

gitlab_pages['enable'] = true

# Слушать на всех интерфейсах, порт 8092
gitlab_pages['external_http'] = ['0.0.0.0:8092']

# Отключить перенаправление HTTP
gitlab_pages['redirect_http'] = false

# Разрешить доступ без контроля (для IP-адреса)
gitlab_pages['access_control'] = false

# Включить inplace_chroot для корректной работы статики
gitlab_pages['inplace_chroot'] = true

# Детальное логирование
gitlab_pages['log_directory'] = "/var/log/gitlab/gitlab-pages"
gitlab_pages['log_format'] = "json"
gitlab_pages['log_verbose'] = true

# Разрешить работу с IP вместо домена
gitlab_pages['domain_config_source'] = 'gitlab'
