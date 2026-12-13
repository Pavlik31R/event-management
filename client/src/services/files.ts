import api from './api';
import { API_URL } from '@/constants';
import type { UploadedFile } from '@/types';

export const filesService = {
  /** Завантаження одного файлу (multipart/form-data, поле "file"). Сервер перевіряє тип, розмір і вміст */
  async upload(file: File) {
    const body = new FormData();
    body.append('file', file);
    // Content-Type виставляється для multipart із межею (boundary); значення за замовчуванням (JSON) не підходить
    const { data } = await api.post<{ file: UploadedFile }>('/files/upload', body, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.file;
  },
};

/** Публічна адреса завантаженого файлу (GET /files/:id доступний без токена, тож підходить для <img src>) */
export const fileUrl = (id: number) => `${API_URL}/files/${id}`;
