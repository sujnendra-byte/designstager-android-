import React from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import Header from '../../components/Header';
import { ToolCard } from '../../components/Cards';
import { T } from '../../components/ui';
import { TOOLS } from '../../lib/tools';
import { C } from '../../lib/theme';

export default function Create() {
  const { width } = useWindowDimensions();
  const pad = 18;
  const half = (width - pad * 2 - 12) / 2;
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title="Create" />
      <ScrollView contentContainerStyle={{ padding: pad, paddingBottom: 30 }}>
        <T size={13.5} color={C.sub} style={{ marginBottom: 14 }}>
          Choose a tool to start creating with AI.
        </T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
          {TOOLS.map((t) => (
            <ToolCard key={t.id} tool={t} width={half} />
          ))}
        </View>

      </ScrollView>
    </View>
  );
}
