#!/bin/bash
# Скрипт для отправки уведомлений в Telegram из GitLab CI

echo "📱 Анализ результатов тестов и отправка в Telegram..."

# Проверка переменных окружения
if [ -z "$TELEGRAM_BOT_TOKEN" ] || [ -z "$TELEGRAM_CHAT_ID" ]; then
    echo "⚠️ Telegram переменные не настроены. Пропускаем отправку уведомления."
    exit 0
fi

# Инициализация счетчиков
TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0
SKIPPED_TESTS=0
RETRIED_TESTS=0

# Поиск сгенерированного Allure отчёта
REPORT_DIR=$(ls -d allure-report-* 2>/dev/null | head -n 1)

if [ -n "$REPORT_DIR" ] && [ -f "$REPORT_DIR/widgets/summary.json" ]; then
    echo "📊 Анализ результатов из $REPORT_DIR/widgets/summary.json..."
    
    SUMMARY_FILE="$REPORT_DIR/widgets/summary.json"
    
    # Извлекаем статистику из summary.json
    PASSED_TESTS=$(grep -oP '"passed"\s*:\s*\K\d+' "$SUMMARY_FILE" 2>/dev/null || echo "0")
    FAILED_TESTS=$(grep -oP '"failed"\s*:\s*\K\d+' "$SUMMARY_FILE" 2>/dev/null || echo "0")
    BROKEN_TESTS=$(grep -oP '"broken"\s*:\s*\K\d+' "$SUMMARY_FILE" 2>/dev/null || echo "0")
    SKIPPED_TESTS=$(grep -oP '"skipped"\s*:\s*\K\d+' "$SUMMARY_FILE" 2>/dev/null || echo "0")
    TOTAL_TESTS=$(grep -oP '"total"\s*:\s*\K\d+' "$SUMMARY_FILE" 2>/dev/null || echo "0")
    
    # Добавляем broken к failed
    FAILED_TESTS=$((FAILED_TESTS + BROKEN_TESTS))
    
    echo "✅ Статистика получена: Passed=$PASSED_TESTS, Failed=$FAILED_TESTS, Skipped=$SKIPPED_TESTS, Total=$TOTAL_TESTS"
else
    echo "⚠️ Allure отчёт не найден, статистика будет пустой"
fi

# Определение статуса пайплайна
case "$CI_JOB_STATUS" in
    "success")
        STATUS_TEXT="УСПЕШНО"
        STATUS_ICON="✅"
        STATUS_COLOR="🟢"
        ;;
    "failed")
        STATUS_TEXT="ПРОВАЛЕНО"
        STATUS_ICON="❌"
        STATUS_COLOR="🔴"
        ;;
    *)
        STATUS_TEXT="НЕСТАБИЛЬНО"
        STATUS_ICON="⚠️"
        STATUS_COLOR="🟡"
        ;;
esac

# Вычисление процента успешности
SUCCESS_RATE=0
if [ $TOTAL_TESTS -gt 0 ]; then
    SUCCESS_RATE=$(( (PASSED_TESTS * 100) / TOTAL_TESTS ))
fi

# Создание прогресс-бара
PROGRESS_BAR=""
FILLED_BARS=$(( SUCCESS_RATE / 5 ))
for i in $(seq 1 $FILLED_BARS); do
    PROGRESS_BAR="${PROGRESS_BAR}█"
done
for i in $(seq $((FILLED_BARS + 1)) 20); do
    PROGRESS_BAR="${PROGRESS_BAR}░"
done

# Формируем ссылку на конкретный отчет Allure Pages
ALLURE_PAGES_BASE="http://allurewsmobile-fa2bea.develop.gitlab.whiteswan.finance"
UNIQUE_REPORT_URL="$ALLURE_PAGES_BASE/reports/pipelinemobile-${CI_PIPELINE_ID}/"
REPORT_LINK_TEXT="📱 [Отчет Pipeline #${CI_PIPELINE_ID}]($UNIQUE_REPORT_URL)"

MESSAGE="$STATUS_COLOR *Результаты мобильных автотестов* $STATUS_ICON

📌 *Основная информация:*
    • *Проект:* ${CI_PROJECT_NAME:-appium-js-tests}
    • *Пайплайн:* #${CI_PIPELINE_ID:-N/A}
    • *Статус:* _${STATUS_TEXT}_
    • *Коммит:* [${CI_COMMIT_SHORT_SHA:-N/A}](${CI_PROJECT_URL:-#}/-/commit/${CI_COMMIT_SHA:-})
    • *Ветка:* ${CI_COMMIT_REF_NAME:-main}
    • *Автор:* ${GITLAB_USER_NAME:-GitLab CI}

📊 *Статистика выполнения:*
\`Успешные    : $(printf "%3d" $PASSED_TESTS)\`
\`Проваленные : $(printf "%3d" $FAILED_TESTS)\`
\`Пропущенные : $(printf "%3d" $SKIPPED_TESTS)\`
\`Всего       : $(printf "%3d" $TOTAL_TESTS)\`

📈 *Успешность:* $SUCCESS_RATE%
\`$PROGRESS_BAR\`

📂 *Ссылки:*
    • [🔄 Пайплайн GitLab](${CI_PIPELINE_URL:-#})
    • $REPORT_LINK_TEXT"

echo "📝 Сообщение для отправки:"
echo "$MESSAGE"
echo ""

# Экранирование специальных символов для JSON
ESCAPED_MESSAGE=$(echo "$MESSAGE" | sed 's/\\/\\\\/g' | sed 's/"/\\"/g' | sed 's/$/\\n/' | tr -d '\n' | sed 's/\\n$//')

# Формирование JSON payload
JSON_PAYLOAD="{
  \"chat_id\": \"$TELEGRAM_CHAT_ID\",
  \"text\": \"$ESCAPED_MESSAGE\",
  \"parse_mode\": \"Markdown\",
  \"disable_web_page_preview\": false
}"

echo "🚀 Отправка уведомления в Telegram..."

# Отправка сообщения в Telegram
RESPONSE=$(curl -s -w "HTTPSTATUS:%{http_code}" -X POST \
  "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage" \
  -H "Content-Type: application/json" \
  -d "$JSON_PAYLOAD")

# Извлечение HTTP статуса и тела ответа
HTTP_STATUS=$(echo $RESPONSE | tr -d '\n' | sed -e 's/.*HTTPSTATUS://')
HTTP_BODY=$(echo $RESPONSE | sed -e 's/HTTPSTATUS:.*//g')

if [ "$HTTP_STATUS" -eq 200 ]; then
    echo "✅ Уведомление успешно отправлено в Telegram"
    echo "📱 Ответ Telegram API: $HTTP_BODY"
else
    echo "❌ Ошибка при отправке уведомления (HTTP $HTTP_STATUS)"
    echo "📱 Ответ API: $HTTP_BODY"
    exit 1
fi

echo "🏁 Скрипт завершен"
