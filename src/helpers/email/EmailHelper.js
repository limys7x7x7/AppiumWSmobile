import axios from 'axios';
import utf8 from 'utf8';
import quotedPrintable from 'quoted-printable';
import * as cheerio from 'cheerio';

// Use MAILHOG_BASE_URL from environment if set, otherwise fallback to previous logic
const MAILHOG_BASE_URL = process.env.MAILHOG_BASE_URL || (process.env.CI ? 'http://mailhog:8025' : 'http://mailhog.testing.whiteswan.finance');
const DEFAULT_HEADERS = { 'Content-Type': 'text/html; charset=UTF-8' };
const EMAIL_SUBJECTS = {
  LOGIN:
    '=?utf-8?Q?=D0=9F=D0=BE=D0=B4=D1=82=D0=B2=D0=B5=D1=80=D0=B4?= =?utf-8?Q?=D0=B8=D1=82=D1=8C_=D0=BF=D0=BE=D1=87=D1=82=D1=83?=',
  RECOVERY:
    '=?utf-8?Q?=D0=9A=D0=BE=D0=B4_=D0=B4=D0=BB=D1=8F_?= =?utf-8?Q?=D0=B2=D0=BE=D1=81=D1=81=D1=82=D0=B0=D0=BD=D0=BE?= =?utf-8?Q?=D0=B2=D0=BB=D0=B5=D0=BD=D0=B8=D1=8F_=D0=BF?= =?utf-8?Q?=D0=B0=D1=80=D0=BE=D0=BB=D1=8F?=',
};
const MAX_RETRIES = 30;
const RETRY_DELAY = 2000;

class EmailHelper {
  static createApiClient() {
    console.log(`EmailHelper: Using Mailhog URL: ${MAILHOG_BASE_URL}`);
    return axios.create({
      baseURL: MAILHOG_BASE_URL,
      withCredentials: true,
      headers: DEFAULT_HEADERS,
    });
  }

  static async fetchEmails() {
    try {
      const api = this.createApiClient();
      const response = await api.get('/api/v1/messages');
      console.log(`EmailHelper: Successfully fetched ${response.data.length || 0} emails`);
      return response.data;
    } catch (error) {
      console.error(`EmailHelper: Failed to fetch emails from ${MAILHOG_BASE_URL}:`, error.message);
      throw new Error(`Failed to fetch emails: ${error.message}`);
    }
  }

  static processEmailBody(body) {
    const decodedBody = utf8.decode(quotedPrintable.decode(body));
    const $ = cheerio.load(decodedBody);
    return $('#code').text().replace(/\s/g, '');
  }

  static async getEmailCode(email) {
    const emails = await this.fetchEmails();
    const filteredEmails = emails
      .filter((elem) => elem.Content.Headers.Subject?.[0]?.includes(EMAIL_SUBJECTS.LOGIN))
      .filter((elem) => elem.Content.Headers.To?.[0]?.includes(email))
      .map((elem) => ({
        date: elem.Created,
        subject: elem.Content.Headers.Subject?.[0] || '',
        body: elem.Content.Body,
      }));
    if (filteredEmails.length === 0) throw new Error('No matching emails found');
    return this.processEmailBody(filteredEmails[0].body);
  }

  static async getWaitEmailCode(email, operation = 'login') {
    const expectedSubject =
      operation === 'recovery' ? EMAIL_SUBJECTS.RECOVERY : EMAIL_SUBJECTS.LOGIN;
    
    console.log(`EmailHelper: Waiting for email code for ${email}, operation: ${operation}`);
    console.log(`EmailHelper: Expected subject pattern: ${expectedSubject}`);
    
    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        const emails = await this.fetchEmails();
        console.log(`EmailHelper: Attempt ${attempt}/${MAX_RETRIES} - Found ${emails.length || 0} total emails`);
        
        const filteredEmails = emails
          .filter((elem) => elem.Content.Headers.Subject?.[0]?.includes(expectedSubject))
          .filter((elem) => elem.Content.Headers.To?.[0]?.includes(email))
          .map((elem) => ({
            date: elem.Created,
            subject: elem.Content.Headers.Subject?.[0] || '',
            body: elem.Content.Body,
          }));
          
        console.log(`EmailHelper: Filtered emails for ${email}: ${filteredEmails.length}`);
        
        if (filteredEmails.length > 0) {
          console.log(`EmailHelper: Found matching email on attempt ${attempt}`);
          return this.processEmailBody(filteredEmails[0].body);
        }
      } catch (error) {
        console.error(`EmailHelper: Attempt ${attempt} failed:`, error.message);
      }
      if (attempt < MAX_RETRIES) {
        console.log(`EmailHelper: Waiting ${RETRY_DELAY}ms before next attempt...`);
        await new Promise((r) => setTimeout(r, RETRY_DELAY));
      }
    }
    throw new Error(`EmailHelper: No email found after ${MAX_RETRIES} attempts for ${email}`);
  }
}

export default EmailHelper;
