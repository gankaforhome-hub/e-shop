import {
  AZURE_TRANSLATOR_KEY,
  AZURE_TRANSLATOR_REGION,
  DEEPL_API_KEY,
} from '@common/constants';
import {
  BadGatewayException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type TranslationProvider = 'azure' | 'deepl';

const REQUEST_TIMEOUT_MS = 15_000;

const AZURE_URL =
  'https://api.cognitive.microsofttranslator.com/translate?api-version=3.0&from=uk&to=en';
//COMMENT Azure answers 403 when the free tier's monthly characters are used up
const AZURE_QUOTA_EXCEEDED = 403;

//COMMENT DeepL free keys end with ":fx" and have their own host
const DEEPL_FREE_URL = 'https://api-free.deepl.com/v2/translate';
const DEEPL_PRO_URL = 'https://api.deepl.com/v2/translate';
//COMMENT DeepL answers 456 when the monthly character quota is used up
const DEEPL_QUOTA_EXCEEDED = 456;

/**
 * Machine translation uk → en for the CMS editors: Azure Translator when its key is set, else
 * DeepL, else off. The result is only a draft the editor reviews and saves; nothing reaches the
 * storefront by itself.
 */
@Injectable()
export class TranslationService {
  private readonly logger = new Logger(TranslationService.name);

  constructor(private readonly configService: ConfigService) {}

  get provider(): TranslationProvider | null {
    if (this.configService.get<string>(AZURE_TRANSLATOR_KEY)) {
      return 'azure';
    }
    if (this.configService.get<string>(DEEPL_API_KEY)) {
      return 'deepl';
    }
    return null;
  }

  /** Same order and length as `texts`; empty strings stay empty and are not sent. */
  async translate(texts: string[]): Promise<string[]> {
    const provider = this.provider;
    if (!provider) {
      throw new ServiceUnavailableException('Translation is not set up');
    }
    const filled = texts.filter(text => text.trim() !== '');
    if (filled.length === 0) {
      return texts;
    }

    const translated =
      provider === 'azure'
        ? await this.viaAzure(filled)
        : await this.viaDeepl(filled);
    let next = 0;
    return texts.map(text =>
      text.trim() === '' ? text : (translated[next++] ?? ''),
    );
  }

  private async viaAzure(texts: string[]): Promise<string[]> {
    const region = this.configService.get<string>(AZURE_TRANSLATOR_REGION);
    const response = await this.send(
      'Azure Translator',
      AZURE_URL,
      {
        'Ocp-Apim-Subscription-Key':
          this.configService.getOrThrow<string>(AZURE_TRANSLATOR_KEY),
        //COMMENT required for a regional resource, absent for a global one
        ...(region && { 'Ocp-Apim-Subscription-Region': region }),
      },
      texts.map(text => ({ Text: text })),
      AZURE_QUOTA_EXCEEDED,
    );
    const result = (await response.json()) as {
      translations: { text: string }[];
    }[];
    return result.map(item => item.translations[0]?.text ?? '');
  }

  private async viaDeepl(texts: string[]): Promise<string[]> {
    const key = this.configService.getOrThrow<string>(DEEPL_API_KEY);
    const response = await this.send(
      'DeepL',
      key.endsWith(':fx') ? DEEPL_FREE_URL : DEEPL_PRO_URL,
      { Authorization: `DeepL-Auth-Key ${key}` },
      {
        text: texts,
        source_lang: 'UK',
        target_lang: 'EN-US',
        preserve_formatting: true,
      },
      DEEPL_QUOTA_EXCEEDED,
    );
    const { translations } = (await response.json()) as {
      translations: { text: string }[];
    };
    return translations.map(item => item.text);
  }

  /** POST JSON; a used-up quota → 503 with "quota" in the message, any other failure → 502. */
  private async send(
    name: string,
    url: string,
    headers: Record<string, string>,
    body: unknown,
    quotaStatus: number,
  ): Promise<Response> {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        ...headers,
        'Content-Type': 'application/json; charset=UTF-8',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    }).catch((error: unknown) => {
      this.logger.error(`${name} is unreachable`, error);
      return null;
    });

    if (response?.status === quotaStatus) {
      throw new ServiceUnavailableException(
        'The monthly translation quota is used up',
      );
    }
    if (!response?.ok) {
      this.logger.error(
        `${name} answered ${response?.status ?? 'nothing'}: ${(await response?.text().catch(() => '')) ?? ''}`,
      );
      throw new BadGatewayException('The translation service failed');
    }
    return response;
  }
}
