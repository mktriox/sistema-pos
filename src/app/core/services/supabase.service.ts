import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class SupabaseService {
  // Inicialización inmediata y directa
  public supabase: SupabaseClient = createClient(environment.supabaseUrl, environment.supabaseKey);
}
